from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from sedia_worker import model
from sedia_worker.agregasi import mingguan
from sedia_worker.model import FITUR_GLM, KALI_BATAS_RAMALAN, MODEL, fitur_glm, kontribusi_kejadian, layak, ramal
from tools.synth.generate import generate
from tools.synth.kalender_stdi import kalender_stdi


def _seri(minggu=156, profil="umum", kelompok="ispa", seed=42):
    s = generate(seed, minggu, profil=profil)
    m = mingguan(s.kunjungan, s.kalender)
    return m[m.kelompok == kelompok].sort_values("minggu").reset_index(drop=True), s.kalender


def _datar(n, nilai):
    return pd.DataFrame({"minggu": pd.date_range("2024-01-01", periods=n, freq="W-MON"), "jumlah": pd.array([nilai] * n, dtype="Int64")})


def test_kelayakan():
    assert not layak("snaive", _datar(55, 20)) and layak("snaive", _datar(56, 20))
    assert not layak("gbq", _datar(104, 9)) and layak("gbq", _datar(104, 10))
    assert layak("ma", _datar(8, 1)) and not layak("glm", _datar(25, 20)) and layak("glm", _datar(26, 20))
    assert not layak("glm", _datar(60, 0)) and not layak("glm", _datar(60, 1)) and layak("glm", _datar(60, 2))
    assert not layak("hw", _datar(103, 20)) and layak("hw", _datar(104, 20))


def test_snaive_skala_hari_buka():
    n = 60
    kal = pd.DataFrame([("Tutup", "libur", pd.Timestamp("2024-02-05"), pd.Timestamp("2024-02-10"), False, True)],
                       columns=["nama", "kode_jenis", "mulai", "selesai", "berulang", "tutup"])
    seri = pd.DataFrame({"minggu": pd.date_range("2024-01-01", periods=n, freq="W-MON"), "jumlah": pd.array([10] * n, dtype="Int64")})
    seri.loc[5, "jumlah"] = pd.NA  # minggu 2024-02-05 tutup
    seri.loc[8, "jumlah"] = 12  # 52 minggu sebelum minggu ke-60
    p = ramal("snaive", seri, kal, 4)
    assert p[0] == 12 and p[1] == 10  # minggu ke-61 vs minggu 9 (buka penuh)
    seri.loc[8, "jumlah"] = 10
    seri.loc[9, "jumlah"] = 6
    assert ramal("snaive", seri, kal, 4)[1] == 6
    # minggu tutup setahun lalu: tidak boleh inf, jatuh ke MA
    seri2 = seri.copy()
    seri2.loc[7, "jumlah"] = 10
    assert np.isfinite(ramal("snaive", seri2, kal, 4)).all()


def test_ma_jendela():
    seri, kal = _seri()
    ujung = seri.jumlah.astype(float).to_numpy()
    for j in (4, 6, 8):
        assert np.allclose(ramal("ma", seri, kal, 4, {"jendela": j}), ujung[-j:].mean())


def test_glm_menangkap_musim():
    seri, kal = _seri()
    latih = seri[seri.minggu <= "2026-10-26"]
    p = ramal("glm", latih, kal, 4)
    dasar = seri[(seri.minggu >= "2026-08-01") & (seri.minggu <= "2026-10-31")].jumlah.astype(float).mean()
    assert p.mean() / dasar >= 1.1


def test_gbq_deterministik_dan_cepat():
    seri, kal = _seri()
    a = ramal("gbq", seri, kal, 4)
    assert np.array_equal(a, ramal("gbq", seri, kal, 4))


def test_hw_mengikuti_musim():
    seri, kal = _seri()
    latih = seri[seri.minggu <= "2026-10-26"]
    p = ramal("hw", latih, kal, 4)
    dasar = seri[(seri.minggu >= "2026-08-01") & (seri.minggu <= "2026-10-31")].jumlah.astype(float).mean()
    assert p.mean() / dasar >= 1.05  # ISPA naik menjelang musim hujan, dari pola tahun-tahun lalu


def test_tidak_negatif():
    seri, kal = _seri()
    for kode in MODEL:
        p = ramal(kode, seri, kal, 4)
        assert len(p) == 4 and (p >= 0).all() and np.isfinite(p).all()


def test_kontribusi():
    seri, kal = _seri()
    latih = seri[seri.minggu <= "2026-10-26"]
    for kode in ("glm", "ma"):
        k = kontribusi_kejadian(kode, latih, kal)
        assert set(k) >= {"musim_hujan", "ujian", "ramadan"} and all(np.isfinite(v) for v in k.values())
    k = kontribusi_kejadian("glm", latih, kal)
    assert max(k, key=k.get) == "musim_hujan" and k["musim_hujan"] > 0


def test_kalender_kosong():
    s = generate(42, 156, profil="umum", tanpa_kejadian=True)
    m = mingguan(s.kunjungan, s.kalender)
    seri = m[m.kelompok == "ispa"].sort_values("minggu").reset_index(drop=True)
    for kode in MODEL:
        assert np.isfinite(ramal(kode, seri, s.kalender, 4)).all()
    assert kontribusi_kejadian("glm", seri, s.kalender)["musim_hujan"] == 0


def test_fitur_glm_pendek():
    assert not [kolom for kolom in fitur_glm(47) if kolom.startswith("fourier_") or kolom == "musim_hujan"]
    assert "ev_libur_akademik" in fitur_glm(47) and "lag_1" in fitur_glm(47)
    assert fitur_glm(104) == FITUR_GLM


def test_ramalan_dibatasi():
    # agregat nyata klinik putri: tanpa batas, glm pada kelompok kecil melambung 3,7–6 × nilai tertinggi yang pernah ada
    putri = pd.read_csv(Path(__file__).parent / "data/putri_mingguan.csv", parse_dates=["minggu"])
    kal = kalender_stdi(2025, 2027)
    for kelompok in ("diare", "gigi"):
        seri = putri[putri.kelompok == kelompok].sort_values("minggu").reset_index(drop=True)
        for n_latih in range(30, len(seri)):
            latih = seri.iloc[:n_latih]
            assert ramal("glm", latih, kal).max() <= KALI_BATAS_RAMALAN * latih.jumlah.max(), (kelompok, n_latih)


def test_ramalan_di_atas_batas_dipotong(monkeypatch):
    latih = _datar(30, 5).assign(jumlah=lambda d: pd.array(range(1, 31), dtype="Int64"))
    monkeypatch.setattr(model, "_rata_terakhir", lambda *_: 10 * 30)
    assert ramal("ma", latih, kalender_stdi(2025, 2027).iloc[:0]).max() == KALI_BATAS_RAMALAN * 30


def test_glm_data_latih_konstan():
    # semua fitur lag konstan lalu dibuang saat fit; ramalan tetap harus jalan
    assert ramal("glm", _datar(30, 5), kalender_stdi(2025, 2027).iloc[:0]) == pytest.approx([5, 5, 5, 5], rel=0.05)
