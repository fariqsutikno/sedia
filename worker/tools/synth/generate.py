"""Generator data klinik sintetis (docs/06-ai-spec.md §14.9)."""
import argparse
from dataclasses import dataclass
from datetime import date, timedelta
from pathlib import Path
from typing import Literal

import numpy as np
import pandas as pd

from tools.synth.kalibrasi_stdi import muat_kalibrasi_stdi
from tools.synth.resep import LEAD_HARI, OBAT, OBAT_STDI, RESEP

HARI_INI = date(2026, 11, 2)
TREN_PER_TAHUN = 1.03
LIBUR_FAKTOR = {"kampus": 0.4, "umum": 0.9}
WABAH_PER_TAHUN = 2
WABAH_KELOMPOK = ("ispa", "diare")
WABAH_FAKTOR = (1.6, 2.0)
NOISE_RESEP = (0.7, 1.3)
FILL_PEMASOK = (0.88, 0.96)
ED_BULAN = (9, 24)
HARI_PER_BULAN = 30
HARI_BUKA_PER_MINGGU = 6  # Senin–Sabtu
PESAN_FAKTOR = 1.15  # [ASUMSI] synthetic only; metode lama: pesan sebesar pemakaian 30 hari terakhir + cadangan kecil
# [ASUMSI] synthetic only: bauran penjamin
PENJAMIN = {"kampus": (0.60, 0.30, 0.10), "umum": (0.30, 0.55, 0.15)}
PENJAMIN["stdi"] = PENJAMIN["kampus"]
NAMA_PENJAMIN = ("umum", "bpjs", "asuransi")

# Tabel §14.9 disalin apa adanya. musim = pengali Nov–Mar, kejadian = pengali per kode_jenis kalender.
GRUP = {
    "ispa": dict(nama="Batuk pilek (ISPA)", base=40, musim=1.25, kejadian={"orientasi": 1.10}, k=8),
    "lambung": dict(nama="Lambung", base=24, musim=1.0, kejadian={"ujian": 1.15, "ramadan": 1.20}, k=10),
    "diare": dict(nama="Diare", base=10, musim=1.10, kejadian={}, k=6),
    "kulit": dict(nama="Kulit", base=7, musim=1.0, kejadian={"orientasi": 1.40}, k=5),
    "nyeri": dict(nama="Nyeri & demam", base=30, musim=1.05, kejadian={}, k=10),
    "kronis": dict(nama="Penyakit kronis", base=15, musim=1.0, kejadian={}, k=30),
}

RAMADAN = {
    2022: ((4, 2), (5, 1)), 2023: ((3, 23), (4, 21)), 2024: ((3, 11), (4, 9)), 2025: ((3, 1), (3, 30)),
    2026: ((2, 18), (3, 19)), 2027: ((2, 8), (3, 9)), 2028: ((1, 28), (2, 25)),
}
KOLOM = {
    "kunjungan": ["tanggal", "kode_icd10", "kelompok", "penjamin"],
    "pemakaian": ["tanggal", "obat", "jumlah", "tak_terlayani"],
    "kalender": ["nama", "kode_jenis", "mulai", "selesai", "berulang", "tutup"],
    "batch_awal": ["obat", "no_batch", "ed", "jumlah", "harga_beli"],
    "pesanan": ["tanggal", "obat", "jumlah", "pemasok", "datang"],
}


@dataclass
class Synth:
    kunjungan: pd.DataFrame
    pemakaian: pd.DataFrame
    kalender: pd.DataFrame
    batch_awal: pd.DataFrame
    pesanan: pd.DataFrame
    wabah: pd.DataFrame  # minggu, kelompok, faktor: kebenaran dasar untuk uji, bukan keluaran CSV


def _kalender(tahun_awal: int, tahun_akhir: int) -> pd.DataFrame:
    baris = []
    for y in range(tahun_awal - 1, tahun_akhir + 1):
        d = date
        baris += [
            ("Musim hujan", "musim_hujan", d(y, 11, 1), d(y + 1, 3, 31), True, False),
            ("Libur akademik akhir tahun", "libur_akademik", d(y, 12, 15), d(y + 1, 1, 10), True, False),
            ("Libur akademik pertengahan tahun", "libur_akademik", d(y, 6, 15), d(y, 7, 31), True, False),
            ("Orientasi mahasiswa baru", "orientasi", d(y, 7, 18), d(y, 7, 31), True, False),
            ("Libur nasional 17 Agustus", "libur_nasional", d(y, 8, 17), d(y, 8, 17), True, True),
        ]
        for semester, awal in (("genap", d(y, 2, 1)), ("ganjil", d(y, 8, 1))):
            for nama, minggu_ke in (("UTS", 9), ("UAS", 17)):
                mulai = awal + timedelta(weeks=minggu_ke - 1)
                baris.append((f"{nama} {semester} {y}", "ujian", mulai, mulai + timedelta(days=13), False, False))
        if y in RAMADAN:
            (bm, dm), (bs, ds) = RAMADAN[y]
            baris.append((f"Ramadan {y}", "ramadan", d(y, bm, dm), d(y, bs, ds), False, False))
    return pd.DataFrame(baris, columns=KOLOM["kalender"])


def _hari_dalam(hari: pd.DatetimeIndex, kal: pd.DataFrame, kode_jenis: str) -> np.ndarray:
    ada = np.zeros(len(hari), dtype=bool)
    for r in kal[kal.kode_jenis == kode_jenis].itertuples():
        ada |= (hari >= pd.Timestamp(r.mulai)) & (hari <= pd.Timestamp(r.selesai))
    return ada


def _faktor_mingguan(ada: np.ndarray, pengali: float) -> np.ndarray:
    # pengali berbobot porsi hari minggu itu yang masuk kejadian
    return 1 + (pengali - 1) * ada.reshape(-1, 7).mean(axis=1)


def _wabah(rng, minggu: pd.DatetimeIndex) -> pd.DataFrame:
    baris = []
    for tahun in sorted(set(minggu.year)):
        kandidat = np.flatnonzero(minggu.year == tahun)
        for i in rng.choice(kandidat, size=min(WABAH_PER_TAHUN, len(kandidat)), replace=False):
            baris.append((minggu[i], rng.choice(WABAH_KELOMPOK), rng.uniform(*WABAH_FAKTOR)))
    return pd.DataFrame(baris, columns=["minggu", "kelompok", "faktor"])


def _wabah_stdi(rng, minggu: pd.DatetimeIndex) -> pd.DataFrame:
    """Wabah = episode nyata diambil utuh (kelompok + faktor tiap minggu); dipotong di batas data."""
    w = muat_kalibrasi_stdi()["wabah"]
    episode = w["episode"]
    baris = []
    for tahun in sorted(set(minggu.year)):
        kandidat = np.flatnonzero(minggu.year == tahun)
        for _ in range(round(len(episode) / w["tahun_data"])):
            e = episode[rng.integers(len(episode))]
            awal = rng.choice(kandidat)
            baris += [(minggu[awal + i], e["kelompok"], f) for i, f in enumerate(e["faktor_mingguan"]) if awal + i < len(minggu)]
    wabah = pd.DataFrame(baris, columns=["minggu", "kelompok", "faktor"])
    # dua episode sekelompok yang tumpang tindih tidak dikalikan: ambil yang lebih besar
    return wabah.groupby(["minggu", "kelompok"], as_index=False).faktor.max()


def _rata_mingguan(profil, weeks, hari, kal) -> dict[str, tuple[np.ndarray, float]]:
    """kelompok -> (rata kunjungan per minggu sebelum wabah, dispersi k)."""
    if profil == "stdi":
        # pengali hasil fit log-linear bersama, jadi dikalikan saat kejadian bertumpuk
        rata = {}
        for kunci, g in muat_kalibrasi_stdi()["kelompok"].items():
            mu = np.full(weeks, g["base_per_minggu"])
            for jenis, pengali in g["pengali"].items():
                mu = mu * _faktor_mingguan(_hari_dalam(hari, kal, jenis), pengali)
            rata[kunci] = (mu, g["dispersi_k"])
        return rata
    tren = TREN_PER_TAHUN ** (np.arange(weeks) / 52)
    libur = _faktor_mingguan(_hari_dalam(hari, kal, "libur_akademik"), LIBUR_FAKTOR[profil])
    hujan = _hari_dalam(hari, kal, "musim_hujan")
    rata = {}
    for kunci, g in GRUP.items():
        mu = g["base"] * _faktor_mingguan(hujan, g["musim"]) * tren * libur
        for jenis, pengali in g["kejadian"].items():
            mu = mu * _faktor_mingguan(_hari_dalam(hari, kal, jenis), pengali)
        rata[kunci] = (mu, g["k"])
    return rata


def _diagnosa(profil) -> dict[str, tuple[list[str], np.ndarray]]:
    """kelompok -> (kode ICD-10, bobot)."""
    if profil == "stdi":
        return {kunci: ([k for k, _ in d], np.array([b for _, b in d])) for kunci, d in muat_kalibrasi_stdi()["diagnosa"].items()}
    return {kunci: ([k for k, _, _ in d], np.array([b for _, b, _ in d])) for kunci, d in RESEP.items()}


def _kunjungan(rng, mulai, weeks, profil, kal, buka, wabah):
    hari = pd.date_range(mulai, periods=weeks * 7)
    minggu = hari[::7]
    diagnosa = _diagnosa(profil)
    baris = []
    for kunci, (mu, k) in _rata_mingguan(profil, weeks, hari, kal).items():
        for r in wabah[wabah.kelompok == kunci].itertuples():
            mu[minggu.get_loc(r.minggu)] *= r.faktor
        y = rng.negative_binomial(k, k / (k + mu))
        kode, bobot = diagnosa[kunci]
        for w in range(weeks):
            hari_buka = np.flatnonzero(buka[w * 7:(w + 1) * 7])
            if y[w] == 0 or len(hari_buka) == 0:
                continue
            per_hari = rng.multinomial(y[w], np.full(len(hari_buka), 1 / len(hari_buka)))
            tanggal = np.repeat(hari[w * 7 + hari_buka], per_hari)
            baris.append(pd.DataFrame({
                "tanggal": tanggal,
                "kode_icd10": rng.choice(kode, size=len(tanggal), p=bobot / bobot.sum()),
                "kelompok": kunci,
            }))
    k = pd.concat(baris).sort_values(["tanggal", "kelompok", "kode_icd10"], kind="stable").reset_index(drop=True)
    k["penjamin"] = rng.choice(NAMA_PENJAMIN, size=len(k), p=PENJAMIN[profil])
    k["tanggal"] = k.tanggal.dt.date
    return k[KOLOM["kunjungan"]]


def _resep_per_kode(profil) -> dict[str, list[tuple[str, float, float]]]:
    """kode ICD-10 -> [(obat, peluang diberikan, satuan)]; template lama selalu diberikan."""
    if profil == "stdi":
        return {kode: [tuple(o) for o in obat] for kode, obat in muat_kalibrasi_stdi()["resep"].items()}
    return {kode: [(obat, 1.0, jumlah) for obat, jumlah in daftar] for d in RESEP.values() for kode, _, daftar in d}


def _permintaan(rng, kunjungan, profil) -> pd.DataFrame:
    """Kebutuhan obat per tanggal dari template resep; noise ±30% per kunjungan."""
    bagian = []
    for kode, obat_list in _resep_per_kode(profil).items():
        for obat, peluang, jumlah in obat_list:
            tanggal = kunjungan.tanggal[kunjungan.kode_icd10 == kode]
            if peluang < 1:
                tanggal = tanggal[rng.random(len(tanggal)) < peluang]
            qty = np.maximum(1, np.round(jumlah * rng.uniform(*NOISE_RESEP, size=len(tanggal))))
            bagian.append(pd.DataFrame({"tanggal": tanggal.values, "obat": obat, "jumlah": qty}))
    return pd.concat(bagian).groupby(["obat", "tanggal"], as_index=False).jumlah.sum()


def _stok(rng, mulai, weeks, permintaan, buka_hari, obat_tabel):
    hari = [mulai + timedelta(days=i) for i in range(weeks * 7)]
    pakai, batch_awal, pesanan = [], [], []
    for obat, (harga_beli, pemasok) in obat_tabel.items():
        diminta = np.zeros(len(hari))
        p = permintaan[permintaan.obat == obat]
        diminta[[(t - mulai).days for t in p.tanggal]] = p.jumlah.values
        if not diminta.any():
            continue
        awal = int(diminta[:HARI_PER_BULAN].sum())
        ed = mulai + timedelta(days=int(rng.uniform(*ED_BULAN) * HARI_PER_BULAN))
        batch_awal.append((obat, f"{obat[:3].upper()}{mulai:%y%m}", ed, awal, harga_beli))
        batches = [[ed, awal]]  # [ed, sisa], dilayani ED terdekat dulu
        datang: list[tuple[date, list]] = []
        bulan_terakhir = (mulai.year, mulai.month)
        for i, t in enumerate(hari):
            for tiba in [d for d in datang if d[0] <= t]:
                batches.append(tiba[1])
                datang.remove(tiba)
            batches = sorted((b for b in batches if b[0] > t and b[1] > 0), key=lambda b: b[0])
            bulan_baru = buka_hari[i] and (t.year, t.month) != bulan_terakhir
            if buka_hari[i]:
                bulan_terakhir = (t.year, t.month)
            if bulan_baru and i >= HARI_PER_BULAN:  # pesanan pertama: awal bulan setelah >=30 hari data
                jumlah = int(np.ceil(PESAN_FAKTOR * diminta[max(0, i - HARI_PER_BULAN):i].sum()))
                if jumlah > 0:
                    tiba = t + timedelta(days=LEAD_HARI[pemasok])
                    diterima = int(round(jumlah * rng.uniform(*FILL_PEMASOK)))
                    ed_baru = tiba + timedelta(days=int(rng.uniform(*ED_BULAN) * HARI_PER_BULAN))
                    pesanan.append((t, obat, jumlah, pemasok, tiba))
                    datang.append((tiba, [ed_baru, diterima]))
            butuh = int(diminta[i])
            if butuh == 0:
                continue
            keluar = 0
            for b in batches:
                ambil = min(b[1], butuh - keluar)
                b[1] -= ambil
                keluar += ambil
            pakai.append((t, obat, keluar, butuh - keluar))
    return (
        pd.DataFrame(pakai, columns=KOLOM["pemakaian"]).sort_values(["tanggal", "obat"], kind="stable").reset_index(drop=True),
        pd.DataFrame(batch_awal, columns=KOLOM["batch_awal"]),
        pd.DataFrame(pesanan, columns=KOLOM["pesanan"]),
    )


def generate(
    seed: int, weeks: int, mulai: date | None = None,
    profil: Literal["kampus", "umum", "stdi"] = "kampus", tanpa_kejadian: bool = False,
) -> Synth:
    if mulai is None:
        senin_ini = HARI_INI - timedelta(days=HARI_INI.weekday())
        mulai = senin_ini - timedelta(weeks=weeks)
    rng = np.random.default_rng(seed)
    tahun_akhir = (mulai + timedelta(weeks=weeks)).year
    if profil == "stdi":
        from tools.synth.kalender_stdi import kalender_stdi  # impor di sini: kalender_stdi mengimpor modul ini
        kal = kalender_stdi(mulai.year, tahun_akhir)
    else:
        kal = _kalender(mulai.year, tahun_akhir)
    kal = kal[(kal.selesai >= mulai) & (kal.mulai <= mulai + timedelta(weeks=weeks))].reset_index(drop=True)
    hari = pd.date_range(mulai, periods=weeks * 7)
    wabah = _wabah_stdi(rng, hari[::7]) if profil == "stdi" else _wabah(rng, hari[::7])
    if tanpa_kejadian:
        kal, wabah = kal.iloc[0:0], wabah.iloc[0:0]
    tutup = _hari_dalam(hari, kal[kal.tutup], "libur_nasional")
    hari_buka = muat_kalibrasi_stdi()["hari_buka_per_minggu"] if profil == "stdi" else HARI_BUKA_PER_MINGGU
    buka = (hari.day_of_week < hari_buka) & ~tutup  # 6 = Senin–Sabtu
    kunjungan = _kunjungan(rng, mulai, weeks, profil, kal, buka, wabah)
    obat_tabel = OBAT_STDI if profil == "stdi" else OBAT
    pemakaian, batch_awal, pesanan = _stok(rng, mulai, weeks, _permintaan(rng, kunjungan, profil), buka, obat_tabel)
    return Synth(kunjungan, pemakaian, kal[KOLOM["kalender"]], batch_awal, pesanan, wabah)


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--seed", type=int, required=True)
    p.add_argument("--weeks", type=int, required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--profil", choices=["kampus", "umum", "stdi"], default="kampus")
    p.add_argument("--tanpa-kejadian", action="store_true")
    a = p.parse_args()
    s = generate(a.seed, a.weeks, profil=a.profil, tanpa_kejadian=a.tanpa_kejadian)
    a.out.mkdir(parents=True, exist_ok=True)
    for nama in KOLOM:
        getattr(s, nama).to_csv(a.out / f"{nama}.csv", index=False)


if __name__ == "__main__":
    main()
