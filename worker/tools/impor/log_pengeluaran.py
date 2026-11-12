"""Membaca log pengeluaran obat klinik (Excel) menjadi kunjungan dan pemakaian.

Kolom nama pasien hanya dipakai di memori untuk mengelompokkan baris menjadi kunjungan;
tidak pernah masuk ke frame, CSV, log, atau pesan galat.
"""

import argparse
from collections import Counter
from dataclasses import dataclass
from datetime import date, datetime
from math import isfinite
from pathlib import Path

import pandas as pd
from openpyxl import load_workbook

from sedia_worker.diagnosa import kamus_bawaan, petakan

PENANDA_SHEET = ("engeluaran", "eluar masuk")
KOLOM_TANGGAL, KOLOM_KETERANGAN, KOLOM_PASIEN, KOLOM_OBAT, KOLOM_KELUAR, KOLOM_DIAGNOSA = 0, 1, 2, 4, 6, 8
JUMLAH_KOLOM_MIN = KOLOM_DIAGNOSA + 1
FORMAT_TANGGAL_TEKS = "%m/%d/%Y"  # satu-satunya bentuk teks yang ditemukan di berkas asli


@dataclass
class LogKlinik:
    kunjungan: pd.DataFrame
    pemakaian: pd.DataFrame
    belum_terpetakan: pd.DataFrame
    ringkasan: dict[str, int]


def _teks(sel) -> str:
    return "" if sel is None else str(sel).strip()


def _tanggal(sel) -> date | None:
    if isinstance(sel, datetime):
        return sel.date()
    if isinstance(sel, date):
        return sel
    try:
        return datetime.strptime(_teks(sel), FORMAT_TANGGAL_TEKS).date()
    except ValueError:
        return None


def _jumlah(sel) -> float | None:
    angka = pd.to_numeric(_teks(sel), errors="coerce")
    return float(angka) if pd.notna(angka) and isfinite(angka) and angka > 0 else None


def _normalkan_nama(nama) -> str:
    return " ".join(_teks(nama).split()).lower()


def _baris_pengeluaran(berkas: Path) -> tuple[list[tuple[date, tuple, float]], int]:
    """Baris pengeluaran terbaca, dan jumlah baris obat+keluar yang dilewati (tanggal/jumlah tak terbaca)."""
    wb = load_workbook(berkas, read_only=True, data_only=True)
    try:
        nama = next((n for n in wb.sheetnames if any(p in n.lower() for p in PENANDA_SHEET)), None)
        if nama is None:
            raise ValueError("Lembar pengeluaran obat tidak ditemukan")
        terbaca, dilewati = [], 0
        for baris in wb[nama].iter_rows(min_row=2, values_only=True):
            baris = tuple(baris) + (None,) * (JUMLAH_KOLOM_MIN - len(baris))
            tanggal, jumlah = _tanggal(baris[KOLOM_TANGGAL]), _jumlah(baris[KOLOM_KELUAR])
            if tanggal and jumlah:
                terbaca.append((tanggal, baris, jumlah))
            elif _teks(baris[KOLOM_OBAT]) and _teks(baris[KOLOM_KELUAR]):
                dilewati += 1
        return terbaca, dilewati
    finally:
        wb.close()


def baca_log(berkas: Path, kamus: dict[str, str]) -> LogKlinik:
    kunjungan_baris: dict[tuple, dict] = {}
    pemakaian_baris: list[tuple] = []
    baris_terbaca, dilewati = _baris_pengeluaran(berkas)
    for no, (tanggal, baris, jumlah) in enumerate(baris_terbaca):
        # pasien tanpa nama tidak digabung: tiap barisnya kunjungan sendiri
        kunci = (tanggal, _normalkan_nama(baris[KOLOM_PASIEN]) or f"#{no}")
        kunj = kunjungan_baris.setdefault(kunci, {"tanggal": tanggal, "teks_asli": "", "kategori_pasien": "", "jumlah_baris": 0})
        # diagnosis sering hanya terisi di sebagian baris obat satu kunjungan; yang pertama terisi dipakai
        kunj["teks_asli"] = kunj["teks_asli"] or _teks(baris[KOLOM_DIAGNOSA])
        kunj["kategori_pasien"] = kunj["kategori_pasien"] or _teks(baris[KOLOM_KETERANGAN])
        kunj["jumlah_baris"] += 1
        pemakaian_baris.append((tanggal, _teks(baris[KOLOM_OBAT]), jumlah, kunci))

    peta_per_kunjungan = {kunci: petakan(k["teks_asli"], kamus) for kunci, k in kunjungan_baris.items()}
    hitung = Counter()
    belum = Counter()
    for kunci, k in kunjungan_baris.items():
        h = peta_per_kunjungan[kunci]
        hitung["bukan_kunjungan" if h.bukan_kunjungan else h.cara] += k["jumlah_baris"]
        if h.cara == "belum":
            belum[k["teks_asli"]] += k["jumlah_baris"]

    kunjungan = pd.DataFrame(
        [
            {"tanggal": k["tanggal"], "kode_icd10": peta_per_kunjungan[kunci].kode_icd10, "teks_asli": k["teks_asli"], "kategori_pasien": k["kategori_pasien"]}
            for kunci, k in kunjungan_baris.items()
            if peta_per_kunjungan[kunci].kode_icd10
        ],
        columns=["tanggal", "kode_icd10", "teks_asli", "kategori_pasien"],
    )
    pemakaian = pd.DataFrame(
        [(t, obat, jumlah, peta_per_kunjungan[kunci].kode_icd10 or "") for t, obat, jumlah, kunci in pemakaian_baris],
        columns=["tanggal", "obat", "jumlah", "kode_icd10"],
    )
    belum_terpetakan = pd.DataFrame(belum.most_common(), columns=["teks_asli", "jumlah_baris"])
    ringkasan = {"baris": len(pemakaian_baris), "kunjungan": len(kunjungan), "dilewati": dilewati} | {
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
