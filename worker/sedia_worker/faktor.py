import re

import numpy as np
import pandas as pd

from sedia_worker.model import MIN_RATA_DIRAMAL

LABEL_KEJADIAN = {"musim_hujan": "musim hujan", "ujian": "ujian", "libur_akademik": "libur akademik",
                  "orientasi": "orientasi", "ramadan": "Ramadan", "libur_nasional": "libur nasional",
                  "vaksinasi": "vaksinasi", "lokal": "kejadian lokal"}
MINGGU_DASAR = 12
FAKTOR_MIN, FAKTOR_MAKS = 0.5, 1.5
AMBANG_BERUBAH = 0.10
HARI_PER_BULAN = 30.44
BULAN_RATA_RATA, BULAN_PERKIRAAN = 3, 12  # cermin di web: page.tsx, baca.ts
# Nilai ini juga enum DB tahap_perkiraan (web/src/db/schema); ubah keduanya bersama.
# Model yang ramalannya hanya rata-rata pemakaian: faktornya = rata-rata pendek / rata-rata 12 minggu, dikalikan lagi
# ke rata-rata 90 hari di rantai pesan → tren terhitung dua kali (analisis-ux.md Revisi 6, simulasi faktor AI).
MODEL_TANPA_FAKTOR = ("ma",)
TAHAP_STOK_MINIMUM = "Stok minimum"
TAHAP_RATA_RATA = "Rata-rata pemakaian"
TAHAP_PERKIRAAN = "Perkiraan SEDIA"


def tahap(bulan_data: float) -> str:
    if bulan_data < BULAN_RATA_RATA:
        return TAHAP_STOK_MINIMUM
    return TAHAP_RATA_RATA if bulan_data < BULAN_PERKIRAAN else TAHAP_PERKIRAAN


def bulan_data(seri_semua: pd.DataFrame) -> float:
    return ((seri_semua["minggu"].max() - seri_semua["minggu"].min()).days + 7) / HARI_PER_BULAN


def _penyebab(kontribusi: dict[str, float], naik: bool) -> str:
    if not kontribusi:
        return ""
    kode = max(kontribusi, key=kontribusi.get) if naik else min(kontribusi, key=kontribusi.get)
    searah = kontribusi[kode] > 0 if naik else kontribusi[kode] < 0
    return f" ({LABEL_KEJADIAN[kode]})" if searah else ""


def hitung_faktor(nama_kelompok: str, kode_model: str, seri: pd.DataFrame, ramalan4: np.ndarray,
                  kontribusi: dict[str, float]) -> tuple[float, str]:
    kelompok = re.sub(r"\s*\(.*\)", "", nama_kelompok).lower()
    if kode_model in MODEL_TANPA_FAKTOR:
        return 1.0, f"Kasus {kelompok} mengikuti rata-rata pemakaian"
    terakhir = seri["jumlah"].dropna().astype(float).tail(MINGGU_DASAR)
    if not terakhir.mean() >= MIN_RATA_DIRAMAL:  # juga menangkap NaN (seri kosong)
        return 1.0, f"Kasus {kelompok} terlalu sedikit untuk diperkirakan"
    dasar = terakhir.mean() * 4
    faktor = float(np.clip(np.sum(ramalan4) / dasar, FAKTOR_MIN, FAKTOR_MAKS))
    if faktor >= 1 + AMBANG_BERUBAH:
        return faktor, f"Kasus {kelompok} diperkirakan naik {round((faktor - 1) * 100)}%{_penyebab(kontribusi, True)}"
    if faktor <= 1 - AMBANG_BERUBAH:
        return faktor, f"Kasus {kelompok} diperkirakan turun {round((1 - faktor) * 100)}%{_penyebab(kontribusi, False)}"
    return faktor, f"Kasus {kelompok} stabil"
