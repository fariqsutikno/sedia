"""Kalibrasi profil replika dari log klinik nyata (desain §7): hanya agregat yang keluar dari sini.

Pakai: uv run python -m tools.synth.kalibrasi data/nyata/putri --out tools/synth/kalibrasi_stdi.json
"""
import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
import statsmodels.api as sm

from sedia_worker.fitur import HARI_PER_MINGGU, JENIS_KEJADIAN
from sedia_worker.kelompok import ATURAN_BAWAAN, cocokkan
from sedia_worker.model import MIN_RATA_DIRAMAL
from tools.synth.kalender_stdi import kalender_stdi

# Pengali per kelompok hanya dipercaya bila kelompok itu punya >= 30 kasus pada hari kejadiannya; kalau tidak, pakai pengali seluruh klinik.
MIN_KASUS_KEJADIAN = 30
DISPERSI_MIN, DISPERSI_MAKS = 2.0, 100.0  # batas dispersi NegBin: di bawah 2 terlalu liar untuk replika, di atas 100 sudah setara Poisson
MIN_PANGSA_DIAGNOSA = 0.01
MIN_PANGSA_RESEP = 0.02
# Sel kecil tidak diterbitkan: di asrama tertutup, kode dengan segelintir kunjungan plus obatnya bisa menunjuk ke orang.
MIN_KUNJUNGAN_KODE = 10
MIN_BARIS_OBAT = 5
DESIMAL_PANGSA = 2
# Minggu lonjakan memenuhi ketiganya: lebih dari 3 × yang dijelaskan kalender dan 3 × tingkat masa kuliah (ekor sebaran
# mingguan biasa dengan dispersi k ≈ 5 jarang melewati 3 ×), minimal 20 kasus, dan lebih dari 3 simpangan baku Poisson.
KALI_WABAH = 3
MIN_KASUS_WABAH = 20
Z_WABAH = 3
DESIMAL = 3


def _kejadian_per_hari(hari: pd.DatetimeIndex, kalender: pd.DataFrame) -> pd.DataFrame:
    """Satu kolom boolean per jenis kejadian. Musim hujan tidak ikut: satu tahun data tidak bisa memisahkannya dari libur."""
    ada = pd.DataFrame(False, index=hari, columns=list(JENIS_KEJADIAN))
    for baris in kalender[kalender.kode_jenis.isin(JENIS_KEJADIAN)].itertuples():
        ada.loc[(hari >= pd.Timestamp(baris.mulai)) & (hari <= pd.Timestamp(baris.selesai)), baris.kode_jenis] = True
    return ada


def _pengali(per_hari: pd.Series, kejadian: pd.DataFrame) -> tuple[float, dict[str, tuple[float, int]]]:
    """(rata-rata hari biasa, kode -> (pengali, jumlah kasus pada hari kejadian itu)) dari regresi Poisson log-linear.

    Diestimasi bersama karena kejadian bisa tumpang tindih (Ramadan dengan awal kuliah, PKKMB dengan libur):
    rasio rata-rata per kejadian akan menghitung hari yang sama dua kali.
    """
    x = kejadian.loc[:, kejadian.nunique() > 1].astype(float)
    koefisien = sm.GLM(per_hari.to_numpy(), sm.add_constant(x, has_constant="add"), family=sm.families.Poisson()).fit().params
    return float(np.exp(koefisien["const"])), {
        kode: (float(np.exp(koefisien[kode])) if kode in x else 1.0, int(per_hari[kejadian[kode]].sum())) for kode in kejadian.columns}


def _pengali_klinik(harian: dict[str, pd.Series], hari_wabah: dict[str, pd.Series], kejadian: pd.DataFrame) -> dict[str, float]:
    """Pengali seluruh klinik: satu regresi Poisson atas semua kelompok dengan intersep per kelompok, tanpa baris hari wabah.

    Yang dibuang hanya baris kelompok yang sedang lonjakan. Meratakan lonjakan dengan harapan dari penaksiran pertama
    membuat pengali kejadian pendek yang tertutup lonjakan satu kelompok tetap tertarik naik.
    """
    baris = [(per_hari[~hari_wabah[kunci]], kejadian[~hari_wabah[kunci]].assign(**{f"kelompok_{k}": float(k == kunci) for k in harian}))
             for kunci, per_hari in harian.items()]
    y = pd.concat([n for n, _ in baris])
    x = pd.concat([ada for _, ada in baris]).astype(float)
    x = x.loc[:, x.nunique() > 1]
    koefisien = sm.GLM(y.to_numpy(), x, family=sm.families.Poisson()).fit().params
    return {kode: float(np.exp(koefisien[kode])) if kode in x else 1.0 for kode in kejadian.columns}


def _minggu_biasa_utuh(per_hari: pd.Series, hari_dipakai: pd.Series) -> pd.Series:
    """Jumlah per minggu (Senin) untuk minggu yang ketujuh harinya dipakai; minggu sebagian akan menurunkan angkanya."""
    senin = per_hari.index - pd.to_timedelta(per_hari.index.day_of_week, unit="D")
    return (per_hari.where(hari_dipakai).groupby(senin)
            .agg(lambda pekan: pekan.sum() if pekan.notna().sum() == HARI_PER_MINGGU else np.nan).dropna())


def _hari_wabah(per_hari: pd.Series, kejadian: pd.DataFrame, pengali_klinik: dict[str, tuple[float, int]]) -> tuple[pd.Series, pd.Series]:
    """(hari dalam minggu lonjakan, harapan harian menurut kalender): lonjakan = jauh di atas yang dijelaskan kalender.

    Bendera outlier AI-1 tidak dipakai di sini: ia juga menyala pada minggu pertama setelah libur (median 26 minggu
    sebelumnya rendah) dan tidak melihat lonjakan yang bertepatan dengan kejadian kalender.
    """
    senin = per_hari.index - pd.to_timedelta(per_hari.index.day_of_week, unit="D")
    biasa = ~kejadian.any(axis=1)
    utuh = _minggu_biasa_utuh(per_hari, biasa)
    # median: tahan terhadap minggu lonjakan itu sendiri; tanpa minggu utuh, rata-rata hari biasa
    dasar_mingguan = utuh.median() if len(utuh) else per_hari[biasa].mean() * HARI_PER_MINGGU
    efek_kalender = np.prod([np.where(kejadian[kode], pengali, 1.0) for kode, (pengali, _) in pengali_klinik.items()], axis=0)
    harapan_harian = pd.Series(dasar_mingguan / HARI_PER_MINGGU * efek_kalender, index=per_hari.index)
    harapan = harapan_harian.groupby(senin).sum()
    nyata = per_hari.groupby(senin).sum()
    # dibanding tingkat masa kuliah juga: minggu libur yang harapannya kecil tidak boleh tertandai hanya karena beberapa kasus
    di_atas_kalender = (nyata > KALI_WABAH * np.maximum(harapan, dasar_mingguan)) & (nyata - harapan > Z_WABAH * np.sqrt(harapan))
    lonjakan = di_atas_kalender & (nyata >= MIN_KASUS_WABAH)
    return pd.Series(senin.isin(lonjakan[lonjakan].index), index=per_hari.index), harapan_harian


def _dispersi(per_minggu_biasa: pd.Series) -> float:
    """Dispersi NegBin dengan metode momen: var = mu + mu²/k."""
    rata, ragam = per_minggu_biasa.mean(), per_minggu_biasa.var()
    if not ragam > rata:  # tidak lebih tersebar dari Poisson (atau data terlalu sedikit)
        return DISPERSI_MAKS
    return float(np.clip(rata**2 / (ragam - rata), DISPERSI_MIN, DISPERSI_MAKS))


def _bulat(nilai: float) -> float:
    return round(float(nilai), DESIMAL)


def kalibrasi(kunjungan: pd.DataFrame, pemakaian: pd.DataFrame, kalender: pd.DataFrame) -> dict:
    kunjungan = kunjungan.assign(tanggal=pd.to_datetime(kunjungan.tanggal),
                                 kelompok=kunjungan.kode_icd10.map(lambda kode: cocokkan(kode, ATURAN_BAWAAN)))
    kunjungan = kunjungan.dropna(subset=["kelompok"])
    hari = pd.date_range(kunjungan.tanggal.min(), kunjungan.tanggal.max())
    kejadian = _kejadian_per_hari(hari, kalender)
    hari_biasa = ~kejadian.any(axis=1)
    harian = {kunci: kunjungan[kunjungan.kelompok == kunci].groupby("tanggal").size().reindex(hari, fill_value=0) for kunci in ATURAN_BAWAAN}
    # kelompok yang terlalu jarang untuk diramal (§14.6.3) tidak masuk replika
    harian = {kunci: per_hari for kunci, per_hari in harian.items() if per_hari.mean() * HARI_PER_MINGGU >= MIN_RATA_DIRAMAL}
    seluruh_klinik = sum(harian.values())
    _, pengali_kasar = _pengali(seluruh_klinik, kejadian)
    wabah_dan_harapan = {kunci: _hari_wabah(per_hari, kejadian, pengali_kasar) for kunci, per_hari in harian.items()}
    hari_wabah = {kunci: wabah for kunci, (wabah, _) in wabah_dan_harapan.items()}
    pengali_klinik = _pengali_klinik(harian, hari_wabah, kejadian)
    senin = hari - pd.to_timedelta(hari.day_of_week, unit="D")

    kelompok, diagnosa, episode = {}, {}, []
    for kunci, per_hari in harian.items():
        wabah = hari_wabah[kunci]
        dasar_harian, pengali_kelompok = _pengali(per_hari[~wabah], kejadian[~wabah])
        kelompok[kunci] = {
            "base_per_minggu": _bulat(dasar_harian * HARI_PER_MINGGU),
            "dispersi_k": _bulat(_dispersi(_minggu_biasa_utuh(per_hari, hari_biasa & ~wabah))),
            "pengali": {kode: _bulat(nilai if n_kasus >= MIN_KASUS_KEJADIAN else pengali_klinik[kode])
                        for kode, (nilai, n_kasus) in pengali_kelompok.items()},
        }
        n_per_kode = kunjungan.loc[kunjungan.kelompok == kunci, "kode_icd10"].value_counts()
        pangsa = n_per_kode[(n_per_kode >= MIN_KUNJUNGAN_KODE) & (n_per_kode / n_per_kode.sum() >= MIN_PANGSA_DIAGNOSA)]
        diagnosa[kunci] = [[kode, round(float(p), DESIMAL_PANGSA)] for kode, p in (pangsa / pangsa.sum()).items()]
        harapan = pd.Series(dasar_harian * np.prod([np.where(kejadian[kode], kelompok[kunci]["pengali"][kode], 1.0)
                                                    for kode in kejadian.columns], axis=0), index=hari)
        # faktor dihitung terhadap harapan kelompok itu sendiri (yang dipakai generator), jadi bisa di bawah ambang deteksi
        minggu_wabah = per_hari[wabah].groupby(senin[wabah]).sum() / harapan[wabah].groupby(senin[wabah]).sum()
        # minggu lonjakan yang berurutan adalah satu episode
        nomor_episode = (minggu_wabah.index.to_series().diff() != pd.Timedelta(days=HARI_PER_MINGGU)).cumsum()
        episode += [{"kelompok": kunci, "faktor_mingguan": [_bulat(f) for f in faktor]}
                    for _, faktor in minggu_wabah.groupby(nomor_episode.to_numpy())]

    n_kunjungan = kunjungan.kode_icd10.value_counts()
    resep = {}
    for kode in sorted({kode for daftar in diagnosa.values() for kode, _ in daftar}):
        obat_kode = pemakaian[pemakaian.kode_icd10 == kode].groupby("obat").jumlah.agg(["size", "mean"])
        # satu baris pemakaian ≈ satu obat pada satu kunjungan, jadi baris ÷ kunjungan ≈ pangsa kunjungan yang mendapat obat itu
        # (obat yang ditulis dua baris pada satu kunjungan terhitung dua kali; karena itu dipotong di 1)
        obat_kode["pangsa"] = (obat_kode["size"] / n_kunjungan[kode]).clip(upper=1)
        obat_kode = obat_kode[(obat_kode.pangsa >= MIN_PANGSA_RESEP) & (obat_kode["size"] >= MIN_BARIS_OBAT)].sort_values("pangsa", ascending=False)
        resep[kode] = [[obat, round(float(b.pangsa), DESIMAL_PANGSA), round(float(b["mean"]), 1)] for obat, b in obat_kode.iterrows()]

    tahun_data = len(hari) / 365.25
    return {
        "hari_buka_per_minggu": int(kunjungan.tanggal.dt.day_of_week.nunique()),
        "kelompok": kelompok,
        "diagnosa": diagnosa,
        "resep": resep,
        # Episode disimpan utuh (kelompok, lama, dan faktor tiap minggunya) supaya replika mengulang wabah yang benar-benar terjadi;
        # ringkasan rentang akan memasangkan faktor terbesar dengan episode terpanjang di kelompok mana pun.
        "wabah": {"tahun_data": _bulat(tahun_data), "episode": episode},
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder_log", type=Path, help="keluaran tools.impor.log_pengeluaran (kunjungan.csv, pemakaian.csv)")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    kunjungan = pd.read_csv(args.folder_log / "kunjungan.csv")
    pemakaian = pd.read_csv(args.folder_log / "pemakaian.csv", keep_default_na=False)
    tahun = pd.to_datetime(kunjungan.tanggal).dt.year
    args.out.write_text(json.dumps(kalibrasi(kunjungan, pemakaian, kalender_stdi(int(tahun.min()), int(tahun.max()))),
                                   indent=1, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
