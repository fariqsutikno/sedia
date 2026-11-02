import numpy as np
import pandas as pd
import pytest

from sedia_worker import backtest, model
from sedia_worker.agregasi import mingguan
from sedia_worker.backtest import HasilModel, pilih, uji_ulang
from tools.synth.generate import generate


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
    seri = _seri([12] * 12 + [8] * 14)  # 26 minggu, ramalan 10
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
    seri = _seri([10 + (i % 5) for i in range(26)])
    r = uji_ulang(seri, seri.iloc[:0], "glm")
    # residu origin j pada h baru dipakai di origin i bila minggu targetnya (j+h-1) < i
    panggilan = iter(dilihat)
    for i in range(26):
        for h in range(1, 5):
            if i + h - 1 < 26:
                assert next(panggilan) == r.residu[h][:max(i - h + 1, 0)], (i, h)


def test_pilih_aturan():
    # 1. kecuali cakupan, pemenang WAPE murah di luar [0.7, 0.9] dibuang
    assert pilih([_hm("snaive", 10), _hm("ma", 12), _hm("glm", 5, cakupan=0.5)]) == "snaive"
    # 3. menang < 10% atas snaive -> ma
    assert pilih([_hm("snaive", 10), _hm("ma", 11), _hm("glm", 9.5)]) == "ma"
    assert pilih([_hm("snaive", 10), _hm("ma", 11), _hm("glm", 8)]) == "glm"
    # 4. snaive tak ada -> banding dengan ma
    assert pilih([_hm("ma", 10), _hm("glm", 9.5)]) == "ma"
    assert pilih([_hm("ma", 10), _hm("glm", 8)]) == "glm"
    # 5. selisih dalam 2% -> yang lebih sederhana
    assert pilih([_hm("snaive", 10), _hm("ma", 5.05), _hm("glm", 5)]) == "ma"
    # Q49: baseline = min(snaive, ma); glm 12% lebih baik dari snaive tapi hanya 5% dari ma -> ma
    assert pilih([_hm("snaive", 10), _hm("ma", 9.3), _hm("glm", 8.8)]) == "ma"
    # Q45: tak ada yang cakupannya sah -> semua tetap
    assert pilih([_hm("snaive", 10, 0.3), _hm("ma", 8, 0.3)]) == "ma"
    with pytest.raises(ValueError):
        pilih([])


def test_interval_kasar_dan_terkalibrasi():
    r = _hm("ma", 1)
    r.residu = {h: [] for h in range(1, 5)}
    lo, hi, kasar = backtest.interval(r, np.array([100.0] * 4))
    assert kasar and lo[0] == pytest.approx(85) and hi[0] == pytest.approx(115)
    r.residu = {h: list(np.linspace(-10, 10, 21)) for h in range(1, 5)}
    lo, hi, kasar = backtest.interval(r, np.array([5.0] * 4))
    assert not kasar and lo[0] == 0.0 and hi[0] == pytest.approx(13.0)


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
            pilihan.append(pilih([h for k in model.MODEL if (h := uji_ulang(seri, s.kalender, k))]))
        n = sum(p in {"snaive", "ma"} for p in pilihan)
        assert n >= 4, (seed, pilihan)
        sederhana.append(n)
    assert sum(sederhana) >= 0.8 * 30, sederhana
