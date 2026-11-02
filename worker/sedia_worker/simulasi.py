"""Simulasi kebijakan pesan bulanan: metode lama vs SEDIA (spec §14.5, data §7.3). Khusus data sintetis."""
import math
from dataclasses import dataclass
from datetime import date, timedelta

import numpy as np
import pandas as pd

from tools.synth.generate import Synth
from tools.synth.resep import LEAD_HARI, OBAT, RESEP

HARI_ED_BARU = 365  # batch baru ED 12 bulan
ISI_PEMASOK = 0.92  # [ASUMSI] Q52: rata-rata isi kiriman generator (0.88–0.96), sama untuk kedua kebijakan
HARI_DASAR_LAMA = 30
HARI_DASAR_SEDIA = 90
HARI_PERIODE = 30
KELIPATAN_KEMASAN = 10  # [ASUMSI] Q47
CADANGAN_TANPA_BAND = 0.6
HARI_CUKUP_TAMBAHAN = 3  # §7.3: HARUS bila hari_cukup < lama_kirim + 3


@dataclass
class HasilKebijakan:
    nama: str
    hari_kosong: int  # hari-obat dengan permintaan tak terlayani
    unit_tak_terlayani: float
    nilai_kedaluwarsa: int
    rata_nilai_stok: int
    jumlah_pesanan: int
    unit_terlayani: float = 0
    nilai_stok_awal: int = 0


def jendela(synth: Synth, minggu: int = 26) -> tuple[date, date]:
    akhir = pd.to_datetime(synth.pemakaian["tanggal"]).max().date()
    return akhir - timedelta(days=minggu * 7 - 1), akhir


def tanggal_pesan(mulai: date, akhir: date) -> list[date]:
    return [d.date() for d in pd.date_range(mulai, akhir) if d.day == 1]


def kelompok_obat() -> dict[str, str]:
    """Tiap obat ke kelompok dengan kebutuhan terbesar di template resep (bobot × jumlah)."""
    beban: dict[str, dict[str, float]] = {}
    for kunci, daftar in RESEP.items():
        for _, bobot, obat_list in daftar:
            for obat, jumlah in obat_list:
                beban.setdefault(obat, {}).setdefault(kunci, 0.0)
                beban[obat][kunci] += bobot * jumlah
    return {obat: max(b, key=b.get) for obat, b in beban.items()}


def _harian(synth: Synth, awal: date, akhir: date) -> tuple[dict[str, np.ndarray], dict[str, np.ndarray]]:
    p = synth.pemakaian.assign(tanggal=pd.to_datetime(synth.pemakaian["tanggal"]).dt.date)
    n = (akhir - awal).days + 1
    diminta, dilayani = {}, {}
    for obat, g in p.groupby("obat"):
        i = [(t - awal).days for t in g.tanggal]
        diminta[obat], dilayani[obat] = np.zeros(n), np.zeros(n)
        diminta[obat][i] = g.jumlah + g.tak_terlayani
        dilayani[obat][i] = g.jumlah
    return diminta, dilayani


def _putar(kebijakan, obat, synth, awal, mulai, hari, D, A, tgl_pesan, faktor):
    harga, pemasok = OBAT[obat]
    lead = LEAD_HARI[pemasok]
    s = (mulai - awal).days
    ba = synth.batch_awal[synth.batch_awal.obat == obat]
    def diterima(q):
        return int(round(q * ISI_PEMASOK))
    po = synth.pesanan[(synth.pesanan.obat == obat) & (synth.pesanan.tanggal < mulai)]
    # Stok awal jendela direkonstruksi dengan memutar ulang riwayat: batch_awal + pesanan nyata - pemakaian nyata,
    # ED pesanan diasumsikan 12 bulan (generator tidak mencatat ED-nya), sehingga stok tak menumpuk tanpa batas.
    batches = [[ed, q] for ed, q in zip(ba.ed, ba.jumlah)]
    tiba = [[d, d + timedelta(days=HARI_ED_BARU), diterima(q)] for q, d in zip(po.jumlah, po.datang)]
    dilayani = A.copy()
    awal_nilai = kedaluwarsa = nilai_stok = pesanan = hari_kosong = 0
    tak_terlayani = terlayani = 0.0
    faktor_kini, rasio_band = 1.0, None
    for i in range(len(hari)):
        dalam = i >= s
        t = hari[i]
        batches += [[ed, q] for d, ed, q in tiba if d <= t]
        tiba = [x for x in tiba if x[0] > t]
        kedaluwarsa += dalam * sum(q for ed, q in batches if ed <= t) * harga
        batches = sorted((b for b in batches if b[0] > t and b[1] > 0), key=lambda b: b[0])
        if i == s:
            awal_nilai = sum(q for _, q in batches) * harga
        if t in faktor:
            faktor_kini, rasio_band = faktor[t]
        if dalam:
            lewat_bulan = t in tgl_pesan
            if kebijakan == "lama":
                usulan = dilayani[max(0, i - HARI_DASAR_LAMA):i].sum() if lewat_bulan else 0
            else:
                harian = D[max(0, i - HARI_DASAR_SEDIA):i].sum() / HARI_DASAR_SEDIA * faktor_kini
                stok = sum(q for _, q in batches) + sum(x[2] for x in tiba)
                # Q51: pesanan mendesak bila garis akan HARUS (§7.3) dan tak ada kiriman di jalan
                mendesak = not lewat_bulan and not tiba and harian > 0 and stok / harian < lead + HARI_CUKUP_TAMBAHAN
                usulan = 0
                if lewat_bulan or mendesak:
                    cadangan = harian * lead * (CADANGAN_TANPA_BAND if rasio_band is None else rasio_band)
                    mentah = max(0.0, harian * HARI_PERIODE + cadangan - stok)
                    usulan = min(math.ceil(mentah / KELIPATAN_KEMASAN) * KELIPATAN_KEMASAN,
                                 math.floor(harian * HARI_ED_BARU / KELIPATAN_KEMASAN) * KELIPATAN_KEMASAN)
            if usulan > 0:
                pesanan += 1
                tiba.append([t + timedelta(days=lead), t + timedelta(days=HARI_ED_BARU), diterima(usulan)])
        sisa = D[i] if dalam else A[i]  # sebelum jendela: hanya yang nyata terlayani
        for b in batches:  # FEFO
            ambil = min(b[1], sisa)
            b[1] -= ambil
            sisa -= ambil
        dilayani[i] = (D[i] if dalam else A[i]) - sisa
        if dalam:
            terlayani += dilayani[i]
            tak_terlayani += sisa
            hari_kosong += sisa > 0
            nilai_stok += sum(q for _, q in batches) * harga
        assert all(q >= 0 for _, q in batches)
    return kedaluwarsa, nilai_stok, pesanan, hari_kosong, tak_terlayani, terlayani, awal_nilai


def jalankan(synth: Synth, faktor_per_minggu: dict[str, dict[date, tuple[float, float | None]]],
             minggu: int = 26) -> tuple[HasilKebijakan, HasilKebijakan]:
    """(metode lama, SEDIA). faktor_per_minggu[kunci kelompok][tanggal pesan] = (faktor, rasio band atas atau None)."""
    mulai, akhir = jendela(synth, minggu)
    awal = pd.to_datetime(synth.pemakaian["tanggal"]).min().date()
    hari = [awal + timedelta(days=i) for i in range((akhir - awal).days + 1)]
    D, A = _harian(synth, awal, akhir)
    tgl = set(tanggal_pesan(mulai, akhir))
    grup = kelompok_obat()
    hasil = []
    for kebijakan, nama in (("lama", "Metode lama"), ("sedia", "SEDIA")):
        jumlah = np.zeros(7)
        for obat in D:
            faktor = faktor_per_minggu.get(grup[obat], {}) if kebijakan == "sedia" else {}
            jumlah += _putar(kebijakan, obat, synth, awal, mulai, hari, D[obat], A[obat], tgl, faktor)
        ked, nilai, pesan, kosong, tak, ter, nilai_awal = jumlah
        hasil.append(HasilKebijakan(nama, int(kosong), float(tak), int(ked), int(nilai / ((akhir - mulai).days + 1)),
                                    int(pesan), float(ter), int(nilai_awal)))
    return hasil[0], hasil[1]

