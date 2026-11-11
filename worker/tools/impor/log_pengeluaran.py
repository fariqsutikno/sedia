"""Membaca log pengeluaran obat klinik (Excel) menjadi kunjungan dan pemakaian.

Kolom nama pasien hanya dipakai di memori untuk mengelompokkan baris menjadi kunjungan;
tidak pernah masuk ke frame, CSV, log, atau pesan galat.
"""

import argparse
from collections import Counter
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path

import pandas as pd
from openpyxl import load_workbook

from sedia_worker.diagnosa import kamus_bawaan, petakan

PENANDA_SHEET = ("engeluaran", "eluar masuk")
KOLOM_TANGGAL, KOLOM_KETERANGAN, KOLOM_PASIEN, KOLOM_OBAT, KOLOM_KELUAR, KOLOM_DIAGNOSA = 0, 1, 2, 4, 6, 8
JUMLAH_KOLOM_MIN = KOLOM_DIAGNOSA + 1
CARA_TANPA_KUNJUNGAN = ("kosong", "belum")


@dataclass
class LogKlinik:
    kunjungan: pd.DataFrame
    pemakaian: pd.DataFrame
    belum_terpetakan: pd.DataFrame
    ringkasan: dict[str, int]


def _teks(sel) -> str:
    return "" if sel is None else str(sel).strip()


def _baris_pengeluaran(berkas: Path):
    wb = load_workbook(berkas, read_only=True, data_only=True)
    try:
        nama = next(n for n in wb.sheetnames if any(p in n for p in PENANDA_SHEET))
        for baris in wb[nama].iter_rows(min_row=2, values_only=True):
            baris = tuple(baris) + (None,) * (JUMLAH_KOLOM_MIN - len(baris))
            tanggal = baris[KOLOM_TANGGAL]
            jumlah = pd.to_numeric(_teks(baris[KOLOM_KELUAR]), errors="coerce")
            if isinstance(tanggal, datetime):
                tanggal = tanggal.date()
            if isinstance(tanggal, date) and pd.notna(jumlah):
                yield tanggal, baris, float(jumlah)
    finally:
        wb.close()


def baca_log(berkas: Path, kamus: dict[str, str]) -> LogKlinik:
    kunjungan_baris: dict[tuple, dict] = {}
    pemakaian_baris: list[tuple] = []
    for no, (tanggal, baris, jumlah) in enumerate(_baris_pengeluaran(berkas)):
        # pasien tanpa nama tidak digabung: tiap barisnya kunjungan sendiri
        kunci = (tanggal, _teks(baris[KOLOM_PASIEN]).lower() or f"#{no}")
        kunj = kunjungan_baris.setdefault(kunci, {"tanggal": tanggal, "teks_asli": "", "kategori_pasien": "", "baris": 0})
        kunj["teks_asli"] = kunj["teks_asli"] or _teks(baris[KOLOM_DIAGNOSA])
        kunj["kategori_pasien"] = kunj["kategori_pasien"] or _teks(baris[KOLOM_KETERANGAN])
        kunj["baris"] += 1
        pemakaian_baris.append((tanggal, _teks(baris[KOLOM_OBAT]), jumlah, kunci))

    hasil = {kunci: petakan(k["teks_asli"], kamus) for kunci, k in kunjungan_baris.items()}
    hitung = Counter()
    belum = Counter()
    for kunci, k in kunjungan_baris.items():
        h = hasil[kunci]
        hitung["bukan_kunjungan" if h.bukan_kunjungan else h.cara] += k["baris"]
        if h.cara == "belum":
            belum[k["teks_asli"]] += k["baris"]

    kunjungan = pd.DataFrame(
        [
            {"tanggal": k["tanggal"], "kode_icd10": hasil[kunci].kode_icd10, "teks_asli": k["teks_asli"], "kategori_pasien": k["kategori_pasien"]}
            for kunci, k in kunjungan_baris.items()
            if hasil[kunci].kode_icd10
        ],
        columns=["tanggal", "kode_icd10", "teks_asli", "kategori_pasien"],
    )
    pemakaian = pd.DataFrame(
        [(t, obat, jumlah, hasil[kunci].kode_icd10 or "") for t, obat, jumlah, kunci in pemakaian_baris],
        columns=["tanggal", "obat", "jumlah", "kode_icd10"],
    )
    belum_terpetakan = pd.DataFrame(belum.most_common(), columns=["teks_asli", "jumlah_baris"])
    ringkasan = {"baris": len(pemakaian_baris), "kunjungan": len(kunjungan)} | {
        c: hitung[c] for c in ("persis", "memuat", "fuzzy", "kosong", "belum", "bukan_kunjungan")
    }
    return LogKlinik(kunjungan, pemakaian, belum_terpetakan, ringkasan)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("berkas", type=Path)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    log = baca_log(args.berkas, kamus_bawaan())
    args.out.mkdir(parents=True, exist_ok=True)
    for nama in ("kunjungan", "pemakaian", "belum_terpetakan"):
        getattr(log, nama).to_csv(args.out / f"{nama}.csv", index=False)
    print(log.ringkasan)


if __name__ == "__main__":
    main()
