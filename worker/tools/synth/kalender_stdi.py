from datetime import date, timedelta

import pandas as pd

from tools.synth.generate import KOLOM, RAMADAN

TAHUN_AKADEMIK_NYATA = (2025, 2026)  # 2025/2026 dan 2026/2027, diketik dari kalender terbit
NAMA_LIBUR_RAMADAN = "Libur Ramadan & Idul Fitri"
LIBUR_RAMADAN_MULAI_SETELAH_AWAL_RAMADAN_HARI = 19
LIBUR_RAMADAN_LAMA_HARI = 20
TAHUN_ACUAN = TAHUN_AKADEMIK_NYATA[0]

d = date
# tahun akademik N/N+1 -> {nama: (kode_jenis, mulai, selesai)}; tahun 2027 hanya PKKMB-nya yang terbit
KALENDER_TERBIT = {
    2025: {
        "UAS ganjil": ("ujian", d(2025, 12, 29), d(2026, 1, 10)),
        "Libur semester ganjil": ("libur_akademik", d(2026, 1, 12), d(2026, 1, 31)),
        "Awal kuliah genap": ("lokal", d(2026, 2, 9), d(2026, 2, 28)),
        NAMA_LIBUR_RAMADAN: ("libur_akademik", d(2026, 3, 9), d(2026, 3, 28)),
        "Pekan Idul Adha": ("libur_nasional", d(2026, 5, 25), d(2026, 5, 30)),
        "UAS genap": ("ujian", d(2026, 6, 29), d(2026, 7, 11)),
        "Libur semester genap": ("libur_akademik", d(2026, 7, 13), d(2026, 8, 29)),
        "PKKMB": ("orientasi", d(2025, 8, 25), d(2025, 8, 29)),
        "Awal kuliah ganjil": ("lokal", d(2025, 9, 8), d(2025, 9, 27)),
    },
    2026: {
        "UAS ganjil": ("ujian", d(2026, 12, 28), d(2027, 1, 9)),
        "Libur semester ganjil": ("libur_akademik", d(2027, 1, 11), d(2027, 1, 30)),
        "Awal kuliah genap": ("lokal", d(2027, 2, 8), d(2027, 2, 27)),
        NAMA_LIBUR_RAMADAN: ("libur_akademik", d(2027, 3, 1), d(2027, 3, 20)),
        "Pekan Idul Adha": ("libur_nasional", d(2027, 5, 14), d(2027, 5, 20)),
        "UAS genap": ("ujian", d(2027, 6, 28), d(2027, 7, 10)),
        "Libur semester genap": ("libur_akademik", d(2027, 7, 12), d(2027, 8, 28)),
        "PKKMB": ("orientasi", d(2026, 8, 24), d(2026, 8, 28)),
        "Awal kuliah ganjil": ("lokal", d(2026, 9, 7), d(2026, 9, 26)),
    },
    2027: {"PKKMB": ("orientasi", d(2027, 8, 23), d(2027, 8, 27))},
}


def _ramadan(tahun: int) -> tuple[tuple[int, int], tuple[int, int]]:
    if tahun not in RAMADAN:
        raise ValueError(f"Kalender STDI hanya tersedia untuk tahun {min(RAMADAN)}–{max(RAMADAN)}; diminta {tahun}")
    return RAMADAN[tahun]


def _geser_tahun(tanggal: date, tahun: int) -> date:
    return tanggal.replace(year=tanggal.year + tahun)


def _tahun_akademik(tahun: int, tahun_akhir: int) -> dict:
    if tahun in TAHUN_AKADEMIK_NYATA:
        return KALENDER_TERBIT[tahun]
    baris = {
        nama: (kode, _geser_tahun(mulai, tahun - TAHUN_ACUAN), _geser_tahun(selesai, tahun - TAHUN_ACUAN))
        for nama, (kode, mulai, selesai) in KALENDER_TERBIT[TAHUN_ACUAN].items()
        # Idul Adha bergeser menurut kalender Hijriah dan tidak ada tabelnya, jadi tidak ditebak
        if nama != "Pekan Idul Adha"
    }
    # libur Ramadan jatuh di tahun kalender tahun+1; di luar jendela tidak perlu RAMADAN-nya
    if tahun + 1 <= tahun_akhir:
        mulai = d(tahun + 1, *_ramadan(tahun + 1)[0]) + timedelta(days=LIBUR_RAMADAN_MULAI_SETELAH_AWAL_RAMADAN_HARI)
        baris[NAMA_LIBUR_RAMADAN] = (
            "libur_akademik", mulai, mulai + timedelta(days=LIBUR_RAMADAN_LAMA_HARI - 1))
    else:
        baris.pop(NAMA_LIBUR_RAMADAN)
    return baris | KALENDER_TERBIT.get(tahun, {})


def kalender_stdi(tahun_awal: int, tahun_akhir: int) -> pd.DataFrame:
    baris = []
    for tahun in range(tahun_awal - 1, tahun_akhir + 1):
        baris += [(nama, kode, mulai, selesai, False, False)
                  for nama, (kode, mulai, selesai) in _tahun_akademik(tahun, tahun_akhir).items()]
        baris.append(("Musim hujan", "musim_hujan", d(tahun, 11, 1), d(tahun + 1, 3, 31), False, False))
    for tahun in range(tahun_awal, tahun_akhir + 1):
        (bm, dm), (bs, ds) = _ramadan(tahun)
        baris.append((f"Ramadan {tahun}", "ramadan", d(tahun, bm, dm), d(tahun, bs, ds), False, False))
    kal = pd.DataFrame(baris, columns=KOLOM["kalender"])
    dalam_jendela = (kal.selesai >= d(tahun_awal, 1, 1)) & (kal.mulai <= d(tahun_akhir, 12, 31))
    return kal[dalam_jendela].sort_values("mulai", kind="stable").reset_index(drop=True)
