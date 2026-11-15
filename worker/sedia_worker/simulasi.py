"""Simulasi kebijakan pesan: metode lama (bulanan) vs SEDIA (titik pesan + isi-sampai + jarak belanja hemat).
Rantai hitung SEDIA: sedia-prototipe/docs/analisis-ux.md, Revisi 6. Khusus data sintetis."""
import math
from statistics import NormalDist
from dataclasses import dataclass
from datetime import date, timedelta

import numpy as np
import pandas as pd
from scipy.stats import poisson

from tools.synth.generate import Synth
from tools.synth.resep import LEAD_HARI, OBAT, RESEP, VEN_OBAT

HARI_ED_BARU = 365  # batch baru ED 12 bulan
ISI_PEMASOK = 0.92  # [ASUMSI] Q52: rata-rata isi kiriman generator (0.88–0.96), sama untuk kedua kebijakan
HARI_DASAR_LAMA = 30
HARI_DASAR_SEDIA = 90
HARI_DASAR_SEDIA_BARU = 28  # jendela pendek: mengejar kenaikan pemakaian yang tertinggal di rata-rata 90 hari
HARI_CEK_STOK = 1  # stok dicek sekali sehari: perlindungan titik pesan = lama tunggu + jeda cek (L + R)
KELIPATAN_KEMASAN = 10  # [ASUMSI] Q47
LAYANAN_VEN = {"V": 0.99, "E": 0.98, "N": 0.95}  # PRD 02-rumus: tingkat layanan per kelas VEN [ASUMSI] tinjau apoteker
KELAS_VEN_BAWAAN = "N"  # obat tanpa kelas
Z_VEN = {kelas: NormalDist().inv_cdf(p) for kelas, p in LAYANAN_VEN.items()}
RASIO_SIGMA_L = 0.5  # [ASUMSI] simpangan lama tunggu = 0,5 × L sampai ada ≥ 5 riwayat
BATAS_POISSON = 10  # kebutuhan selama (T + L) di bawah ini: sebaran normal tidak berlaku
BIAYA_SEKALI_BELANJA = 25_000  # [ASUMSI] Rp, transport + waktu
BIAYA_SIMPAN_TAHUNAN = 0.20  # [ASUMSI] modal 10% + tempat 5% + susut 5%
JARAK_BELANJA_MIN, JARAK_BELANJA_MAKS = 7, 60
HARI_SETAHUN = 365


def _layanan(z: float) -> float:
    """z → peluang stok cukup selama menunggu barang (sebaran normal)."""
    return 0.5 * math.erfc(-z / math.sqrt(2))


def jarak_belanja_hemat(nilai_pemakaian_setahun: float, biaya_sekali_belanja: float = BIAYA_SEKALI_BELANJA,
                        biaya_simpan: float = BIAYA_SIMPAN_TAHUNAN) -> int:
    """EOQ multi-barang (Economic Order Interval): T* = √(2B / hV) tahun, dalam hari, dibatasi 7–60."""
    if nilai_pemakaian_setahun <= 0:
        return JARAK_BELANJA_MAKS
    hari = math.sqrt(2 * biaya_sekali_belanja / (biaya_simpan * nilai_pemakaian_setahun)) * HARI_SETAHUN
    return int(min(max(round(hari), JARAK_BELANJA_MIN), JARAK_BELANJA_MAKS))


def titik_pesan_dan_isi(d: float, sd: float, lama: float, sd_lama: float, jarak: float, z: float = Z_VEN[KELAS_VEN_BAWAAN],
                        stok_minimum: float = 0) -> tuple[float, float]:
    """(titik pesan, isi-sampai) per obat. Obat jarang (d×(T+L) < 10) memakai kuantil Poisson;
    stok_minimum menjadi lantai titik pesan (obat vital yang hampir tak pernah dipakai)."""
    if d * (jarak + lama) < BATAS_POISSON:
        layanan = _layanan(z)
        rop = float(poisson.ppf(layanan, d * lama)) if d > 0 else 0.0
        isi = float(poisson.ppf(layanan, d * (jarak + lama))) if d > 0 else 0.0
    else:
        cadangan = z * math.sqrt(lama * sd ** 2 + d ** 2 * sd_lama ** 2)
        rop, isi = d * lama + cadangan, d * (jarak + lama) + cadangan
    rop = max(rop, stok_minimum)
    return rop, max(isi, rop)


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
    jarak_belanja: int = 0  # hari antar belanja rutin


def jendela(synth: Synth, minggu: int = 26) -> tuple[date, date]:
    akhir = pd.to_datetime(synth.pemakaian["tanggal"]).max().date()
    return akhir - timedelta(days=minggu * 7 - 1), akhir


def tanggal_pesan(mulai: date, akhir: date) -> list[date]:
    return [d.date() for d in pd.date_range(mulai, akhir) if d.day == 1]


def kelompok_obat(resep=RESEP) -> dict[str, str]:
    """Tiap obat ke kelompok dengan kebutuhan terbesar di template resep (bobot × jumlah)."""
    beban: dict[str, dict[str, float]] = {}
    for kunci, daftar in resep.items():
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


def _putar(kebijakan, obat_tabel, obat, synth, awal, mulai, hari, D, A, tgl_pesan, faktor, tgl_belanja, jarak, z):
    harga, pemasok = obat_tabel[obat]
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
    faktor_kini = 1.0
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
            faktor_kini, _ = faktor[t]
        if dalam:
            lewat_bulan = t in tgl_pesan
            if kebijakan == "lama":
                usulan = dilayani[max(0, i - HARI_DASAR_LAMA):i].sum() if lewat_bulan else 0
            else:
                riwayat = D[max(0, i - HARI_DASAR_SEDIA):i]
                baru = D[max(0, i - HARI_DASAR_SEDIA_BARU):i]
                # Ambil yang lebih besar dari 90 dan 28 hari: saat pemakaian naik, rata-rata panjang tertinggal
                harian = max(riwayat.mean(), baru.mean()) * faktor_kini
                sd_harian = max(riwayat.std(), baru.std()) * faktor_kini
                # Yang sedang dibelikan sudah berupa jumlah yang benar-benar datang (x[2]); pesanan dibagi rata-rata
                # pemenuhan pemasok supaya kekurangan kiriman tidak menjadi hari kosong (ketidakpastian pemasok)
                stok = sum(q for _, q in batches) + sum(x[2] for x in tiba)
                rop, isi = titik_pesan_dan_isi(harian, sd_harian, lead + HARI_CEK_STOK, lead * RASIO_SIGMA_L, jarak, z)
                # Belanja rutin tiap `jarak` hari; di antaranya, usulan mendesak bila stok ≤ titik pesan
                usulan = 0
                if (t in tgl_belanja and stok < isi) or stok <= rop:
                    mentah = max(0.0, isi - stok) / ISI_PEMASOK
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
             minggu: int = 26, z: float | None = None, obat_tabel: dict[str, tuple[int, str]] = OBAT,
             resep=RESEP) -> tuple[HasilKebijakan, HasilKebijakan]:
    """(metode lama, SEDIA). faktor_per_minggu[kunci kelompok][tanggal pesan] = (faktor, rasio band atas atau None).
    obat_tabel dan resep: tabel profil data (bawaan: profil lama).
    z None = z per kelas VEN obat (VEN_OBAT); angka = z seragam untuk semua obat (menghitung harga satu tingkat layanan)."""
    mulai, akhir = jendela(synth, minggu)
    awal = pd.to_datetime(synth.pemakaian["tanggal"]).min().date()
    hari = [awal + timedelta(days=i) for i in range((akhir - awal).days + 1)]
    D, A = _harian(synth, awal, akhir)
    tgl = set(tanggal_pesan(mulai, akhir))
    grup = kelompok_obat(resep)
    s = (mulai - awal).days
    nilai_setahun = sum(D[o][max(0, s - HARI_SETAHUN):s].sum() * obat_tabel[o][0] for o in D) * HARI_SETAHUN / min(s, HARI_SETAHUN)
    jarak = jarak_belanja_hemat(nilai_setahun)
    tgl_belanja = {mulai + timedelta(days=k) for k in range(0, (akhir - mulai).days + 1, jarak)}
    hasil = []
    for kebijakan, nama in (("lama", "Metode lama"), ("sedia", "SEDIA (layanan VEN 99/98/95%)" if z is None else f"SEDIA (layanan {_layanan(z):.0%})")):
        jumlah = np.zeros(7)
        for obat in D:
            faktor = faktor_per_minggu.get(grup[obat], {}) if kebijakan == "sedia" else {}
            z_obat = z if z is not None else Z_VEN[VEN_OBAT.get(obat, KELAS_VEN_BAWAAN)]
            jumlah += _putar(kebijakan, obat_tabel, obat, synth, awal, mulai, hari, D[obat], A[obat], tgl, faktor, tgl_belanja, jarak, z_obat)
        ked, nilai, pesan, kosong, tak, ter, nilai_awal = jumlah
        hasil.append(HasilKebijakan(nama, int(kosong), float(tak), int(ked), int(nilai / ((akhir - mulai).days + 1)),
                                    int(pesan), float(ter), int(nilai_awal), jarak if kebijakan == "sedia" else HARI_DASAR_LAMA))
    return hasil[0], hasil[1]

