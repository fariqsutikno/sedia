import numpy as np
import pandas as pd

from sedia_worker.config import ZONA_JAKARTA
from sedia_worker.kelompok import ATURAN_BAWAAN, cocokkan

HARI_BUKA_PER_MINGGU = 6  # Senin–Sabtu [ASUMSI] Q44
JENDELA_OUTLIER_MINGGU = 26
MIN_RIWAYAT_OUTLIER = 8
MAD_KALI_OUTLIER = 5
JENIS_KELUAR_PELAYANAN = ("keluar_resep", "keluar_ruang")
KOLOM_PEMAKAIAN = ["obat_id", "tanggal", "keluar_pelayanan", "tak_terlayani", "keluar_sebagai_pengganti",
                   "pengganti_untuk_ini", "kebutuhan_nyata"]


def minggu_iso(tanggal: pd.Series) -> pd.Series:
    """Tanggal Senin pada minggu ISO tiap tanggal (tanggal sudah tanggal kalender Jakarta)."""
    t = pd.to_datetime(tanggal).dt.normalize()
    return t - pd.to_timedelta(t.dt.day_of_week, unit="D")


def _hari_tutup(kalender: pd.DataFrame) -> set:
    # ponytail: berulang tidak diperluas ke tahun lain; data DB sudah menyimpan tiap tahun. Perluas bila tidak.
    tutup = kalender[kalender["tutup"]]
    return {d for r in tutup.itertuples() for d in pd.date_range(r.mulai, r.selesai)}


def _hari_buka_senin(senin: pd.Timestamp, tutup: set) -> list[pd.Timestamp]:
    return [d for d in pd.date_range(senin, periods=HARI_BUKA_PER_MINGGU) if d not in tutup]


def hari_buka(kalender: pd.DataFrame, minggu: pd.Series) -> pd.Series:
    tutup = _hari_tutup(kalender)
    return minggu.map(lambda m: len(_hari_buka_senin(pd.Timestamp(m), tutup))).astype(int)


def _outlier(jumlah: pd.Series) -> pd.Series:
    """Nilai > median + 5·MAD dari 26 minggu sebelumnya (belum termasuk dirinya)."""
    nilai = jumlah.astype("float64").to_numpy()
    tanda = np.zeros(len(nilai), dtype=bool)
    for i in range(len(nilai)):
        lalu = nilai[max(0, i - JENDELA_OUTLIER_MINGGU):i]
        lalu = lalu[~np.isnan(lalu)]
        if len(lalu) < MIN_RIWAYAT_OUTLIER or np.isnan(nilai[i]):
            continue
        med = np.median(lalu)
        tanda[i] = nilai[i] > med + MAD_KALI_OUTLIER * np.median(np.abs(lalu - med))
    return pd.Series(tanda, index=jumlah.index)


def mingguan(kunjungan: pd.DataFrame, kalender: pd.DataFrame,
             aturan: dict[str, list[str]] = ATURAN_BAWAAN) -> pd.DataFrame:
    tgl = pd.to_datetime(kunjungan["tanggal"]).dt.normalize()
    if "kelompok" in kunjungan:
        kel = kunjungan["kelompok"]
    else:  # baris DB: hanya kode_icd10
        kel = kunjungan["kode_icd10"].map(lambda k: cocokkan(k, aturan))
    ada = pd.DataFrame({"kelompok": kel, "minggu": minggu_iso(tgl)}).dropna()
    tutup = _hari_tutup(kalender)

    awal, akhir = tgl.min(), tgl.max()
    semua = pd.date_range(awal - pd.Timedelta(days=awal.day_of_week), akhir - pd.Timedelta(days=akhir.day_of_week), freq="W-MON")
    # Minggu tepi dibuang bila hari buka pertama/terakhirnya di luar rentang data.
    minggu_penuh = []
    for senin in semua:
        buka = _hari_buka_senin(senin, tutup)
        if not buka or (buka[0] >= awal and buka[-1] <= akhir):
            minggu_penuh.append(senin)
    hasil = []
    for kunci in aturan:
        h = ada[ada.kelompok == kunci].groupby("minggu").size()
        d = pd.DataFrame({"kelompok": kunci, "minggu": minggu_penuh})
        d["hari_buka"] = [len(_hari_buka_senin(m, tutup)) for m in d.minggu]
        d["jumlah"] = pd.array(d.minggu.map(h).fillna(0), dtype="Int64")
        d.loc[d.hari_buka == 0, "jumlah"] = pd.NA
        d["outlier"] = _outlier(d["jumlah"])
        hasil.append(d)
    return pd.concat(hasil, ignore_index=True)


def _per_hari_jakarta(waktu: pd.Series, jumlah: pd.Series, obat_id: pd.Series, nama: str) -> pd.DataFrame:
    tanggal = pd.to_datetime(waktu, utc=True).dt.tz_convert(ZONA_JAKARTA).dt.tz_localize(None).dt.normalize()
    return jumlah.groupby([obat_id, tanggal.rename("tanggal")]).sum().rename(nama).reset_index()


def pemakaian_harian(mutasi: pd.DataFrame, tak_terlayani: pd.DataFrame | None = None) -> pd.DataFrame:
    """Q42: kebutuhan_nyata = keluar_pelayanan + tak_terlayani. Kolom pengganti belum ada sumbernya, jadi 0."""
    m = mutasi[mutasi["jenis"].isin(JENIS_KELUAR_PELAYANAN)]
    d = _per_hari_jakarta(m["waktu"], -m["jumlah"], m["obat_id"], "keluar_pelayanan")
    if tak_terlayani is not None and not tak_terlayani.empty:
        t = _per_hari_jakarta(tak_terlayani["waktu"], tak_terlayani["jumlah"], tak_terlayani["obat_id"], "tak_terlayani")
        d = d.merge(t, on=["obat_id", "tanggal"], how="outer").fillna(0)
    else:
        d["tak_terlayani"] = 0
    for kolom in ("keluar_sebagai_pengganti", "pengganti_untuk_ini"):
        d[kolom] = 0
    d["kebutuhan_nyata"] = d["keluar_pelayanan"] + d["tak_terlayani"]
    return d[KOLOM_PEMAKAIAN].sort_values(["obat_id", "tanggal"], ignore_index=True)
