import numpy as np
import pandas as pd

from sedia_worker.agregasi import mingguan
from sedia_worker.fitur import KOLOM, bangun
from tools.synth.generate import generate


def _ispa(seed=42, minggu=156, profil="umum"):
    s = generate(seed, minggu, profil=profil)
    m = mingguan(s.kunjungan, s.kalender)
    return m[m.kelompok == "ispa"].sort_values("minggu").reset_index(drop=True), s.kalender


def test_kolom_persis_dan_minggu_depan():
    seri, kal = _ispa()
    f = bangun(seri, kal, 4)
    assert list(f.columns) == KOLOM and len(f) == len(seri) + 4
    assert f.lag_1.iloc[-4] == seri.jumlah.iloc[-1] and np.isnan(f.lag_1.iloc[-3])


def test_tanpa_kebocoran():
    seri, kal = _ispa()
    t = 100
    ubah = seri.copy()
    ubah["jumlah"] = ubah["jumlah"].astype("Int64")
    ubah.loc[t, "jumlah"] = 999
    a, b = bangun(seri, kal), bangun(ubah, kal)
    pd.testing.assert_frame_equal(a.iloc[:t + 1], b.iloc[:t + 1])
    assert not a.iloc[t + 1].equals(b.iloc[t + 1])


def test_fourier_dan_kejadian():
    seri, kal = _ispa()
    f = bangun(seri, kal, 4)
    i = seri.index[seri.minggu == "2025-12-01"][0]  # di dalam 1 Nov – 31 Mar
    assert f.musim_hujan[i] == 1.0
    assert f.musim_hujan.iloc[-1] == 1.0  # 2026-11-02, diproyeksikan dari berulang
    assert f.fourier_s1.between(-1, 1).all()
