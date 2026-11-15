"""Lima model kandidat AI-2 (spec §14.4). Semua ramalan titik, dipotong ≥ 0."""
import warnings

import lightgbm as lgb
import numpy as np
import pandas as pd
import statsmodels.api as sm
from statsmodels.tsa.holtwinters import ExponentialSmoothing

from sedia_worker.fitur import HARI_PER_MINGGU, JENIS_KEJADIAN, bangun

KODE_KONTRIBUSI = ("musim_hujan", *JENIS_KEJADIAN)

# Urutan = dari yang paling sederhana; dipakai pilih() saat WAPE seri.
MODEL = ("snaive", "ma", "hw", "glm", "gbq")
# hw: dua musim penuh. glm: setengah tahun cukup karena pengaruh kalender dipelajari dari kejadiannya, bukan dari musim.
MIN_MINGGU = {"snaive": 56, "ma": 8, "hw": 104, "glm": 26, "gbq": 104}
# Musim tahunan (Fourier dan musim hujan) baru dipakai dari dua tahun data: satu tahun tidak bisa memisahkannya dari libur.
# Di data nyata 47 minggu, Fourier membuat glm meledak dan musim hujan membalik arah faktor satu kelompok.
MIN_MINGGU_MUSIM_TAHUNAN = 104
FITUR_MUSIM_TAHUNAN = ("fourier_s1", "fourier_c1", "fourier_s2", "fourier_c2", "musim_hujan")
KALI_BATAS_RAMALAN = 3  # ramalan dipotong pada 3 × minggu tertinggi di data latih
MIN_RATA_GBQ = 10
MIN_RATA_DIRAMAL = 2  # §14.6.3: di bawah 2 kunjungan/minggu kelompok tidak diramal; glm pun tak bisa dipasang pada deret nol
JENDELA_BAWAAN = 4
MINGGU_SETAHUN = 52
MINGGU_VALIDASI_GBQ = 12
SABAR_GBQ = 30
N_POHON_GBQ = 300
FITUR_GLM = ["fourier_s1", "fourier_c1", "fourier_s2", "fourier_c2", "musim_hujan",
             *[f"ev_{k}" for k in JENIS_KEJADIAN], "lag_1", "ma_4", "tren"]
PARAM_GBQ = dict(objective="quantile", alpha=0.5, num_leaves=15, min_data_in_leaf=10,
                 learning_rate=0.05, deterministic=True, num_threads=1, force_row_wise=True, verbose=-1)


def layak(kode: str, seri: pd.DataFrame) -> bool:
    ada = seri["jumlah"].dropna()
    if kode == "gbq" and ada.mean() < MIN_RATA_GBQ:
        return False
    if kode == "glm" and not ada.mean() >= MIN_RATA_DIRAMAL:  # juga menangkap NaN (deret kosong)
        return False
    return len(ada) >= MIN_MINGGU[kode]


def _rata_terakhir(latih: pd.DataFrame, n: int) -> float:
    return float(latih["jumlah"].dropna().astype("float64").iloc[-n:].mean())


def _rekursif(latih, kalender, h, prediksi) -> np.ndarray:
    """Tiap langkah: bangun fitur minggu berikutnya dari latih + ramalan sebelumnya, lalu `prediksi(baris_fitur)`."""
    kerja = latih[["minggu", "jumlah"]].copy()
    kerja["jumlah"] = kerja["jumlah"].astype("float64")
    hasil = []
    for _ in range(h):
        baris = bangun(kerja, kalender, 1).iloc[[-1]]
        nilai = max(float(prediksi(baris)), 0.0)
        hasil.append(nilai)
        kerja.loc[len(kerja)] = [pd.Timestamp(kerja["minggu"].iloc[-1]) + pd.Timedelta(days=HARI_PER_MINGGU), nilai]
    return np.array(hasil)


def _snaive(latih, kalender, h):
    f = bangun(latih, kalender, h)
    f["hb_lalu"] = f["hari_buka"].shift(MINGGU_SETAHUN)
    depan = f.iloc[-h:]
    ma = _rata_terakhir(latih, JENDELA_BAWAAN)
    nilai = depan["lag_52"] * depan["hari_buka"] / depan["hb_lalu"].where(depan["hb_lalu"] > 0)  # minggu tutup setahun lalu -> NaN -> MA
    return nilai.fillna(ma).to_numpy()


def fitur_glm(n_minggu_ada: int) -> list[str]:
    if n_minggu_ada >= MIN_MINGGU_MUSIM_TAHUNAN:
        return FITUR_GLM
    return [kolom for kolom in FITUR_GLM if kolom not in FITUR_MUSIM_TAHUNAN]


def _matriks_glm(f: pd.DataFrame, kolom_fitur: list[str]) -> pd.DataFrame:
    x = f[kolom_fitur].copy()
    x["ma_4"] = np.log1p(x["ma_4"])
    x["lag_1"] = np.log1p(x["lag_1"].fillna(f["ma_4"]))
    x["tren"] = x["tren"] / MINGGU_SETAHUN
    return x


def _fit_glm(latih, kalender):
    """Kembalikan (koefisien per kolom, kolom terpakai, fitur yang dibangun sebelum kolom konstan dibuang). NegBin; Poisson bila gagal atau α tak hingga."""
    f = bangun(latih, kalender)
    y = latih["jumlah"].astype("float64").to_numpy()
    kolom_fitur = fitur_glm(int((~np.isnan(y)).sum()))
    x = _matriks_glm(f, kolom_fitur)
    sah = ~np.isnan(y) & x.notna().all(axis=1).to_numpy() & (f["hari_buka"] > 0).to_numpy()
    x, y, hb = x[sah], y[sah], f["hari_buka"].to_numpy()[sah]
    x = x.loc[:, x.nunique() > 1]  # kolom konstan (mis. kejadian tak pernah ada) membuat matriks singular
    x = sm.add_constant(x, has_constant="add")
    offset = np.log(hb)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        try:
            b = sm.NegativeBinomial(y, x, offset=offset).fit(disp=0, maxiter=200).params
            alfa = b.iloc[-1]
            if not (np.isfinite(b).all() and alfa > 0):
                raise ValueError("dispersi tak sah")
            return b.iloc[:-1], list(x.columns), kolom_fitur
        except Exception:
            b = sm.GLM(y, x, family=sm.families.Poisson(), offset=offset).fit().params
            return b, list(x.columns), kolom_fitur


def cocok_dalam_sampel(kode: str, latih: pd.DataFrame, kalender: pd.DataFrame, params: dict | None = None) -> np.ndarray:
    """Ramalan satu langkah di dalam data latih memakai parameter yang dipasang pada seluruh data latih (galat latih).
    NaN di baris yang tak bisa dinilai. Hanya glm dan ma: dua model yang layak pada riwayat < 1 tahun."""
    if kode == "ma":
        jendela = (params or {}).get("jendela", JENDELA_BAWAAN)
        return latih["jumlah"].astype("float64").rolling(jendela).mean().shift(1).to_numpy()
    if kode != "glm":
        raise ValueError(kode)
    b, kolom, kolom_fitur = _fit_glm(latih, kalender)
    f = bangun(latih, kalender)
    x = sm.add_constant(_matriks_glm(f, kolom_fitur), has_constant="add")[kolom].to_numpy()
    hb = f["hari_buka"].to_numpy().astype("float64")
    with np.errstate(divide="ignore"):
        return np.where(hb > 0, np.exp(x @ b.to_numpy() + np.log(hb)), 0.0)


def _glm(latih, kalender, h):
    b, kolom, kolom_fitur = _fit_glm(latih, kalender)

    def prediksi(baris):
        hb = baris["hari_buka"].iloc[0]
        x = sm.add_constant(_matriks_glm(baris, kolom_fitur), has_constant="add")[kolom].to_numpy()[0]
        return np.exp(x @ b.to_numpy() + np.log(hb)) if hb > 0 else 0.0
    return _rekursif(latih, kalender, h, prediksi)


def _hw(latih, h):
    """Holt-Winters (= triple exponential smoothing): aditif, tren teredam, di log1p karena hitungan bisa nol.
    Minggu tutup diisi 0. Tidak memakai kalender: musimnya dianggap tetap tiap tahun."""
    y = np.log1p(latih["jumlah"].astype("float64").fillna(0).to_numpy())
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        m = ExponentialSmoothing(y, trend="add", damped_trend=True, seasonal="add",
                                 seasonal_periods=MINGGU_SETAHUN, initialization_method="estimated").fit()
    return np.expm1(m.forecast(h))


def _gbq(latih, kalender, h, rng_seed):
    f = bangun(latih, kalender)
    y = latih["jumlah"].astype("float64").to_numpy()
    f, y = f[~np.isnan(y)], y[~np.isnan(y)]
    n = len(y) - MINGGU_VALIDASI_GBQ
    latih_set, uji_set = lgb.Dataset(f.iloc[:n], y[:n]), lgb.Dataset(f.iloc[n:], y[n:])
    m = lgb.train({**PARAM_GBQ, "seed": rng_seed}, latih_set, N_POHON_GBQ, valid_sets=[uji_set],
                  callbacks=[lgb.early_stopping(SABAR_GBQ, verbose=False)])
    return _rekursif(latih, kalender, h, lambda baris: m.predict(baris)[0])


def ramal(kode: str, latih: pd.DataFrame, kalender: pd.DataFrame, h: int = 4, params: dict | None = None,
          rng_seed: int = 42) -> np.ndarray:
    if kode == "snaive":
        out = _snaive(latih, kalender, h)
    elif kode == "ma":
        out = np.full(h, _rata_terakhir(latih, (params or {}).get("jendela", JENDELA_BAWAAN)))
    elif kode == "hw":
        out = _hw(latih, h)
    elif kode == "glm":
        out = _glm(latih, kalender, h)
    elif kode == "gbq":
        out = _gbq(latih, kalender, h, rng_seed)
    else:
        raise ValueError(kode)
    tertinggi = latih["jumlah"].astype("float64").max()
    return np.clip(out, 0, None if np.isnan(tertinggi) else KALI_BATAS_RAMALAN * tertinggi)


def _kolom_fitur_kejadian(kode: str) -> str:
    return kode if kode == "musim_hujan" else f"ev_{kode}"


def kontribusi_kejadian(kode: str, latih: pd.DataFrame, kalender: pd.DataFrame, h: int = 4) -> dict[str, float]:
    """Kontribusi bertanda tiap jenis kejadian pada perkiraan h minggu ke depan."""
    f = bangun(latih, kalender, h)
    depan = f.iloc[-h:]
    if kode == "glm":
        b, kolom, _ = _fit_glm(latih, kalender)
        return {k: float(b[kol] * depan[kol].sum()) if (kol := _kolom_fitur_kejadian(k)) in kolom else 0.0 for k in KODE_KONTRIBUSI}
    y = latih["jumlah"].astype("float64").reset_index(drop=True)
    hasil = {}
    for k in KODE_KONTRIBUSI:
        ada = (f[_kolom_fitur_kejadian(k)].iloc[:len(y)] > 0) & y.notna()
        lain = y[~ada & y.notna()]
        if not ada.any() or lain.empty or lain.mean() == 0:
            hasil[k] = 0.0
            continue
        hasil[k] = float((y[ada].mean() / lain.mean() - 1) * depan[_kolom_fitur_kejadian(k)].mean())
    return hasil
