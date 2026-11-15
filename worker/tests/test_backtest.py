from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from sedia_worker import backtest, model
from sedia_worker.agregasi import mingguan
from sedia_worker.backtest import MIN_LATIH_UJI, HasilModel, indeks_origin, pilih, uji_ulang
from tools.synth.generate import generate
from tools.synth.kalender_stdi import kalender_stdi

# Agregat mingguan klinik putri STDI (47 minggu nyata, tanpa data pasien).
PUTRI = pd.read_csv(Path(__file__).parent / "data/putri_mingguan.csv", parse_dates=["minggu"])
KALENDER_STDI = kalender_stdi(2025, 2027)
LATIH = [10] * MIN_LATIH_UJI  # minggu latih sebelum origin pertama


def _hm(kode, wape, cakupan=0.8):
    return HasilModel(kode, {}, wape, cakupan, 0, 0, wape, 9, 26, {})


def _seri(nilai):
    return pd.DataFrame({"minggu": pd.date_range("2024-01-01", periods=len(nilai), freq="W-MON"),
                         "jumlah": pd.array(nilai, dtype="Int64")})


@pytest.fixture
def model_stub(monkeypatch):
    monkeypatch.setattr(model, "layak", lambda k, s: True)
    monkeypatch.setattr(model, "ramal", lambda k, latih, kal, h=4, params=None, rng_seed=42: np.full(h, 10.0))


def test_wape_manual(model_stub):
    seri = _seri(LATIH + [12] * 12 + [8] * 14)  # 26 minggu dinilai, ramalan 10
    r = uji_ulang(seri, seri.iloc[:0], "glm")
    # tiap target kena di antara 12 minggu pertama (galat 2) dan 14 sisanya (galat 2) -> WAPE = 2 / rata y
    y = np.array([12] * 12 + [8] * 14)
    pasangan = [y[i + h] for i in range(26) for h in range(4) if i + h < 26]
    assert r.wape == pytest.approx(2 * len(pasangan) / sum(pasangan))
    assert r.n_origin == 26


def test_residu_tanpa_masa_depan(model_stub, monkeypatch):
    dilihat = []
    asli = backtest._batas
    monkeypatch.setattr(backtest, "_batas", lambda res, yhat: dilihat.append(list(res)) or asli(res, yhat))
    seri = _seri(LATIH + [10 + (i % 5) for i in range(26)])
    r = uji_ulang(seri, seri.iloc[:0], "glm")
    # residu origin j pada h baru dipakai di origin i bila minggu targetnya (j+h-1) < i; semua horizon digabung
    panggilan = iter(dilihat)
    for i in range(26):
        lewat = [x for g in range(1, 5) for x in r.residu[g][:max(i - g + 1, 0)]]
        for h in range(1, 5):
            if i + h - 1 < 26:
                assert next(panggilan) == lewat, (i, h)


def _putri(kelompok=None):
    if kelompok is None:
        return PUTRI.groupby("minggu", as_index=False).agg(jumlah=("jumlah", "sum"), hari_buka=("hari_buka", "first"))
    return PUTRI[PUTRI.kelompok == kelompok].sort_values("minggu").reset_index(drop=True)


def test_origin_riwayat_pendek():
    assert list(indeks_origin(_seri([10] * 47))) == list(range(26, 47))
    assert uji_ulang(_seri([10] * 20), KALENDER_STDI.iloc[:0], "ma") is None  # belum ada origin dengan 26 minggu latih
    assert list(indeks_origin(_seri([10] * 156))) == list(range(130, 156))
    berlubang = _seri([10] * 10 + [None] * 3 + [10] * 37)  # 3 minggu tutup: origin pertama mundur 3 posisi, bukan hilang
    assert list(indeks_origin(berlubang)) == list(range(29, 50))


def test_semua_nol_tak_dinilai():
    # kelompok yang tak punya kasus di minggu yang dinilai: WAPE tak terdefinisi, bukan galat
    assert uji_ulang(_seri([5] * 30 + [0] * 30), KALENDER_STDI.iloc[:0], "ma") is None


def test_glm_riwayat_pendek_tanpa_fourier():
    seri = _putri()
    origin = indeks_origin(seri)
    glm = uji_ulang(seri, KALENDER_STDI, "glm")
    naif = backtest._jalankan(seri, KALENDER_STDI, "ma", {"jendela": 1}, origin, [])
    assert glm.wape_4minggu < 0.35
    assert glm.wape_4minggu < naif.wape_4minggu
    assert glm.n_origin == 21


def test_kelompok_kecil_kalah_dari_ma():
    seri = _putri("gigi")  # ±4 kasus per minggu: glm tidak boleh terpilih
    assert pilih([u for kode in model.MODEL if (u := uji_ulang(seri, KALENDER_STDI, kode))]) == "ma"


def _hm_galat(kode, galat_h1, jendela=None):
    """HasilModel dengan galat h=1 per origin (y = 10, ŷ = 10 - galat)."""
    r = _hm(kode, float(np.mean(galat_h1)))
    r.params = {"jendela": jendela} if jendela else {}
    r.ramalan_dinilai = [(i, 1, 10.0, 10.0 - g, 0.0, 20.0) for i, g in enumerate(galat_h1)]
    return r


def test_pilih_sederhana_kecuali_rumit_bermakna_lebih_tepat():
    rng = np.random.default_rng(0)
    naif = rng.uniform(2, 4, 13)
    # glm rata-rata 15% lebih tepat tapi tak konsisten: DM tak bermakna -> yang sederhana tetap
    acak = naif * 0.85 + rng.normal(0, 3, 13)
    assert pilih([_hm_galat("ma", naif, 1), _hm_galat("glm", np.abs(acak))]) == "ma"
    # glm lebih tepat konsisten di tiap origin -> naik tangga
    assert pilih([_hm_galat("ma", naif, 1), _hm_galat("glm", naif - 1)]) == "glm"
    # cakupan tidak ikut memilih (ISPA nyata: saringan cakupan membuang glm 67% dan memilih ma)
    glm = _hm_galat("glm", naif - 1)
    glm.cakupan = 0.5
    assert pilih([_hm_galat("ma", naif, 1), glm]) == "glm"
    # urutan masukan tak berpengaruh; tangga dibanding dengan pilihan sejauh ini
    assert pilih([_hm_galat("glm", np.abs(acak)), _hm_galat("ma", naif, 1)]) == "ma"
    with pytest.raises(ValueError):
        pilih([])


def test_uji_dm_satu_sisi():
    assert backtest.uji_dm(np.array([-1.0, -1.1, -0.9, -1.0, -1.2, -0.8]), satu_sisi=True) < 0.001
    assert backtest.uji_dm(np.array([1.0, 1.1, 0.9, 1.0, 1.2, 0.8]), satu_sisi=True) > 0.999


def test_interval_kasar_dan_terkalibrasi():
    r = _hm("ma", 1)
    r.residu = {h: [] for h in range(1, 5)}
    lo, hi, kasar = backtest.interval(r, np.array([100.0] * 4))
    assert kasar and lo[0] == pytest.approx(50) and hi[0] == pytest.approx(150)
    r.residu = {h: [-1.5, 0.5, 1.0] for h in range(1, 5)}  # residu relatif, 12 tergabung dari 4 horizon
    lo, hi, kasar = backtest.interval(r, np.array([10.0] * 4))
    assert not kasar and lo[0] == 0.0 and hi[0] == pytest.approx(20.0)


def test_pita_terkalibrasi_data_nyata():
    # Q64: pita ±15% / residu mutlak per horizon hanya menutup 26-31% minggu nyata
    assert 0.70 <= uji_ulang(_putri(), KALENDER_STDI, "glm").cakupan <= 0.90


@pytest.mark.lambat
def test_tanpa_kejadian_menang_sederhana():
    # Q50: satu backtest 26 origin pada data stasioner memilih glm/gbq ~1 dari 6 kelompok karena noise
    sederhana = []
    for seed in range(42, 47):
        s = generate(seed, 156, tanpa_kejadian=True)
        m = mingguan(s.kunjungan, s.kalender)
        pilihan = []
        for _, seri in m.groupby("kelompok"):
            seri = seri.sort_values("minggu").reset_index(drop=True)
            teruji = [h for k in model.MODEL if (h := uji_ulang(seri, s.kalender, k))]
            if teruji:  # kelompok tanpa kasus di data sintetis tidak punya apa-apa untuk dipilih
                pilihan.append(pilih(teruji))
        n = sum(p in {"snaive", "ma"} for p in pilihan)
        assert n >= 4, (seed, pilihan)
        sederhana.append(n)
    assert sum(sederhana) >= 0.8 * 30, sederhana


def _putri_per_kelompok():
    return [_putri(k) for k in PUTRI.kelompok.unique()]


def test_tertahan_tak_bocor_ke_pengembangan():
    # mengubah minggu tertahan tidak boleh mengubah satu angka pun di pengembangan: pilihan, jendela MA, residu, pita
    from tools.backtest.evaluasi import akhir_pengembangan
    seri = _putri("ispa")
    akhir = akhir_pengembangan(seri)
    rusak = seri.copy()
    rusak.loc[akhir:, "jumlah"] = rusak.loc[akhir:, "jumlah"] * 5
    for kode in ("ma", "glm"):
        a, b = uji_ulang(seri, KALENDER_STDI, kode, akhir), uji_ulang(rusak, KALENDER_STDI, kode, akhir)
        assert a.ramalan_dinilai == b.ramalan_dinilai and a.params == b.params
        assert max(i + h - 1 for i, h, *_ in a.ramalan_dinilai) < akhir


@pytest.mark.xfail(strict=True, reason="Q64: sejak naif menang di 7 kelompok, cakupan tertahan 93% (pengembangan 65%); "
                   "menyempitkan pita memakai minggu tertahan = bocor. strict: lulus lagi -> hapus tanda ini")
def test_cakupan_tertahan_data_nyata():
    # Q64: pita 80% di 8 minggu tertahan (tak pernah dipakai memilih atau menyetel) harus menutup 70-90% semua kelompok
    from tools.backtest.evaluasi import cakupan, evaluasi_kelompok
    semua = [r for seri in _putri_per_kelompok() for r in evaluasi_kelompok(seri, KALENDER_STDI).tertahan.ramalan_dinilai]
    assert backtest.CAKUPAN_MIN <= cakupan(semua) <= backtest.CAKUPAN_MAKS


def test_uji_dm():
    uji_dm = backtest.uji_dm
    assert uji_dm(np.array([-1.0, -1.1, -0.9, -1.0, -1.2, -0.8])) < 0.001
    assert uji_dm(np.array([1.0, -1.0, 1.0, -1.0])) == pytest.approx(1.0)
