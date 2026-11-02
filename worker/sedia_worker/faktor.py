import re
from typing import Literal

import numpy as np
import pandas as pd

LABEL_KEJADIAN = {"musim_hujan": "musim hujan", "ujian": "ujian", "libur_akademik": "libur akademik",
                  "orientasi": "orientasi", "ramadan": "Ramadan", "libur_nasional": "libur nasional",
                  "vaksinasi": "vaksinasi", "lokal": "kejadian lokal"}
MINGGU_DASAR = 12
MIN_RATA_MINGGUAN = 2
FAKTOR_MIN, FAKTOR_MAKS = 0.5, 1.5
AMBANG_BERUBAH = 0.10
HARI_PER_BULAN = 30.44
BULAN_RATA_RATA, BULAN_PERKIRAAN = 3, 12


def tahap(bulan_data: float) -> Literal["Stok minimum", "Rata-rata pemakaian", "Perkiraan SEDIA"]:
    if bulan_data < BULAN_RATA_RATA:
        return "Stok minimum"
    return "Rata-rata pemakaian" if bulan_data < BULAN_PERKIRAAN else "Perkiraan SEDIA"


def bulan_data(seri_semua: pd.DataFrame) -> float:
    return ((seri_semua["minggu"].max() - seri_semua["minggu"].min()).days + 7) / HARI_PER_BULAN


def _penyebab(kontribusi: dict[str, float], naik: bool) -> str:
    kode = max(kontribusi, key=kontribusi.get) if naik and kontribusi else None
    if not naik and kontribusi:
        kode = min(kontribusi, key=kontribusi.get)
    if kode is None or (kontribusi[kode] <= 0 if naik else kontribusi[kode] >= 0):
        return ""
    return f" ({LABEL_KEJADIAN[kode]})"


def hitung_faktor(nama_kelompok: str, seri: pd.DataFrame, ramalan4: np.ndarray,
                  kontribusi: dict[str, float]) -> tuple[float, str]:
    kelompok = re.sub(r"\s*\(.*\)", "", nama_kelompok).lower()
    terakhir = seri["jumlah"].dropna().astype(float).tail(MINGGU_DASAR)
    if terakhir.mean() < MIN_RATA_MINGGUAN:
        return 1.0, f"Kasus {kelompok} terlalu sedikit untuk diperkirakan"
    dasar = terakhir.mean() * 4
    faktor = float(np.clip(np.sum(ramalan4) / dasar, FAKTOR_MIN, FAKTOR_MAKS)) if dasar else 1.0
    if faktor >= 1 + AMBANG_BERUBAH:
        return faktor, f"Kasus {kelompok} diperkirakan naik {round((faktor - 1) * 100)}%{_penyebab(kontribusi, True)}"
    if faktor <= 1 - AMBANG_BERUBAH:
        return faktor, f"Kasus {kelompok} diperkirakan turun {round((1 - faktor) * 100)}%{_penyebab(kontribusi, False)}"
    return faktor, f"Kasus {kelompok} stabil"
