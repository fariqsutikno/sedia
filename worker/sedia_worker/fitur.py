"""Fitur AI-2 (spec §14.3). Tiap baris hanya memakai informasi sebelum minggunya."""
import numpy as np
import pandas as pd

from sedia_worker.agregasi import hari_buka

JENIS_KEJADIAN = ("ujian", "libur_akademik", "orientasi", "ramadan", "libur_nasional", "vaksinasi", "lokal")
KOLOM = (["lag_1", "lag_2", "lag_4", "lag_52", "ma_4", "ma_8", "fourier_s1", "fourier_c1", "fourier_s2", "fourier_c2",
          "musim_hujan"] + [f"ev_{k}" for k in JENIS_KEJADIAN] + ["hari_buka", "tren"])
MINGGU_PER_TAHUN = 52.18
HARI_PER_MINGGU = 7
TAHUN_PROYEKSI = 3  # berulang diproyeksikan sebanyak ini ke depan; cukup untuk horison 1–4 minggu


def kalender_diperluas(kalender: pd.DataFrame) -> pd.DataFrame:
    """Baris berulang digeser per tahun penuh (bulan-hari sama); tumpang tindih dengan baris asli tak masalah."""
    if kalender.empty:
        return kalender
    ulang = kalender[kalender["berulang"]]
    geser = [ulang.assign(mulai=pd.to_datetime(ulang.mulai) + pd.DateOffset(years=n),
                          selesai=pd.to_datetime(ulang.selesai) + pd.DateOffset(years=n))
             for n in range(1, TAHUN_PROYEKSI + 1)]
    return pd.concat([kalender.assign(mulai=pd.to_datetime(kalender.mulai), selesai=pd.to_datetime(kalender.selesai)), *geser],
                     ignore_index=True)


def _pecahan_kejadian(kal: pd.DataFrame, kode: str, minggu: pd.Series) -> np.ndarray:
    baris = kal[kal.kode_jenis == kode]
    awal, akhir = baris.mulai.to_numpy("datetime64[D]"), baris.selesai.to_numpy("datetime64[D]")
    hari = np.concatenate([np.arange(a, z + np.timedelta64(1, "D")) for a, z in zip(awal, akhir)] or [np.array([], dtype="datetime64[D]")])
    pekan = minggu.to_numpy("datetime64[D]")[:, None] + np.arange(HARI_PER_MINGGU)
    return np.isin(pekan, hari).mean(axis=1)


def _rata_sebelumnya(nilai: np.ndarray, n: int) -> np.ndarray:
    """Rata-rata n nilai non-NA sebelum tiap posisi."""
    hasil = np.full(len(nilai), np.nan)
    for i in range(len(nilai)):
        lalu = nilai[:i][~np.isnan(nilai[:i])][-n:]
        if len(lalu):
            hasil[i] = lalu.mean()
    return hasil


def bangun(seri: pd.DataFrame, kalender: pd.DataFrame, minggu_depan: int = 0) -> pd.DataFrame:
    senin = pd.to_datetime(seri["minggu"]).reset_index(drop=True)
    depan = pd.Series(senin.iloc[-1] + pd.to_timedelta(np.arange(1, minggu_depan + 1) * HARI_PER_MINGGU, unit="D"), dtype=senin.dtype)
    minggu = pd.concat([senin, depan], ignore_index=True)
    jumlah = np.concatenate([seri["jumlah"].astype("float64").to_numpy(), np.full(minggu_depan, np.nan)])
    kal = kalender_diperluas(kalender)

    f = pd.DataFrame(index=range(len(minggu)))
    for lag in (1, 2, 4, 52):
        f[f"lag_{lag}"] = pd.Series(jumlah).shift(lag)
    f["ma_4"], f["ma_8"] = _rata_sebelumnya(jumlah, 4), _rata_sebelumnya(jumlah, 8)
    pekan = minggu.dt.isocalendar().week.to_numpy()
    for k in (1, 2):
        sudut = 2 * np.pi * k * pekan / MINGGU_PER_TAHUN
        f[f"fourier_s{k}"], f[f"fourier_c{k}"] = np.sin(sudut), np.cos(sudut)
    f["musim_hujan"] = _pecahan_kejadian(kal, "musim_hujan", minggu)
    for k in JENIS_KEJADIAN:
        f[f"ev_{k}"] = _pecahan_kejadian(kal, k, minggu)
    f["hari_buka"] = hari_buka(kal, minggu).to_numpy()
    f["tren"] = ((minggu - minggu.iloc[0]).dt.days // HARI_PER_MINGGU).to_numpy()
    return f[KOLOM].astype("float64")
