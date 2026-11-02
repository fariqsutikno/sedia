import numpy as np
import pandas as pd

from sedia_worker.agregasi import mingguan
from sedia_worker.model import MODEL, kontribusi_kejadian, layak, ramal
from tools.synth.generate import generate


def _seri(minggu=156, profil="umum", kelompok="ispa", seed=42):
    s = generate(seed, minggu, profil=profil)
    m = mingguan(s.kunjungan, s.kalender)
    return m[m.kelompok == kelompok].sort_values("minggu").reset_index(drop=True), s.kalender


def _datar(n, nilai):
    return pd.DataFrame({"minggu": pd.date_range("2024-01-01", periods=n, freq="W-MON"), "jumlah": pd.array([nilai] * n, dtype="Int64")})


def test_kelayakan():
    assert not layak("snaive", _datar(55, 20)) and layak("snaive", _datar(56, 20))
    assert not layak("gbq", _datar(104, 9)) and layak("gbq", _datar(104, 10))
    assert layak("ma", _datar(8, 1)) and not layak("glm", _datar(51, 20))


def test_snaive_skala_hari_buka():
    seri, kal = _seri()
    p = ramal("snaive", seri, kal, 4)
    from sedia_worker.fitur import bangun
    f = bangun(seri, kal, 4).iloc[-4:]
    hb_lalu = bangun(seri, kal, 4).hari_buka.shift(52).iloc[-4:]
    assert np.allclose(p, np.clip(f.lag_52 * f.hari_buka / hb_lalu, 0, None))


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
    import time
    seri, kal = _seri()
    t = time.time()
    a = ramal("gbq", seri, kal, 4)
    assert time.time() - t < 3
    assert np.array_equal(a, ramal("gbq", seri, kal, 4))


def test_tidak_negatif():
    seri, kal = _seri()
    for kode in MODEL:
        p = ramal(kode, seri, kal, 4)
        assert len(p) == 4 and (p >= 0).all() and np.isfinite(p).all()


def test_kontribusi():
    seri, kal = _seri()
    for kode in ("glm", "ma"):
        k = kontribusi_kejadian(kode, seri, kal)
        assert set(k) >= {"ujian", "ramadan"} and all(np.isfinite(v) for v in k.values())
