import re
from datetime import date
from pathlib import Path

import pandas as pd
from conftest import KELOMPOK

from sedia_worker.agregasi import hari_buka, minggu_iso, mingguan, pemakaian_harian
from sedia_worker.kelompok import ATURAN_BAWAAN, cocokkan
from tools.synth.generate import generate

KAL_KOSONG = pd.DataFrame(columns=["nama", "kode_jenis", "mulai", "selesai", "berulang", "tutup"])


def _kunjungan(tanggal, kode="J06.9"):
    return pd.DataFrame({"tanggal": pd.to_datetime(tanggal), "kode_icd10": kode})


def test_prefiks_rentang_dan_urutan():
    assert [cocokkan(k, ATURAN_BAWAAN) for k in ("J06.9", "R10.1", "R51", "Z00", "K52.9")] == ["ispa", "lambung", "nyeri", None, "diare"]


def test_kelompok_baru_dan_batas_k():
    contoh = {"J11.1": "ispa", "R53": "nyeri", "N94.6": "anemia_haid", "T14.1": "luka", "Z48.0": "luka",
              "K02.9": "gigi", "E79.0": "kronis", "Z00.0": None, "K21.9": "lambung"}
    assert {k: cocokkan(k, ATURAN_BAWAAN) for k in contoh} == contoh


def test_prefiks_seed_setara_rentang():
    # DB menyimpan awalan datar (seed web); hasilnya harus sama dengan rentang ATURAN_BAWAAN untuk semua kategori.
    assert len(KELOMPOK) == len(ATURAN_BAWAAN)
    seed = dict(zip(ATURAN_BAWAAN, KELOMPOK.values()))
    kode = [f"{h}{n:02d}.{d}" for h in "ABCDEFGHIJKLMNOPQRSTUVWXYZ" for n in range(100) for d in (0, 9)]
    assert [cocokkan(k, seed) for k in kode] == [cocokkan(k, ATURAN_BAWAAN) for k in kode]


def test_seed_web_sama_dengan_conftest():
    teks = (Path(__file__).resolve().parents[2] / "web/src/db/seed/data.ts").read_text()
    seed = {}
    for nama, prefiks in re.findall(r'nama: "([^"]+)", prefixes: \[([^\]]*)\]', teks):
        seed[nama] = re.findall(r'"([^"]+)"', prefiks)
    assert seed, "tidak ada kelompok terbaca dari data.ts"
    seed.pop("Lainnya", None)
    assert list(seed.items()) == list(KELOMPOK.items())


def test_minggu_senin_jakarta():
    assert minggu_iso(pd.Series(pd.to_datetime(["2026-11-01", "2026-11-02"]))).tolist() == list(pd.to_datetime(["2026-10-26", "2026-11-02"]))


def test_minggu_tutup_null():
    kal = pd.DataFrame([("Tutup", "libur", date(2026, 10, 12), date(2026, 10, 17), False, True)], columns=KAL_KOSONG.columns)
    hari = pd.date_range("2026-10-05", "2026-10-25", freq="D")
    hari = hari[hari.day_of_week < 6]
    m = mingguan(_kunjungan(hari.drop(pd.date_range("2026-10-12", "2026-10-17"), errors="ignore")), kal)
    ispa = m[m.kelompok == "ispa"].set_index("minggu")
    assert pd.isna(ispa.loc["2026-10-12", "jumlah"]) and ispa.loc["2026-10-12", "hari_buka"] == 0
    assert ispa.loc["2026-10-05", "jumlah"] == 6
    assert hari_buka(kal, pd.Series(pd.to_datetime(["2026-10-12"]))).tolist() == [0]


def test_minggu_tepi_dibuang():
    m = mingguan(_kunjungan(pd.date_range("2026-10-07", "2026-10-25")), KAL_KOSONG)  # mulai Rabu
    assert m.minggu.min() == pd.Timestamp("2026-10-12") and m.minggu.max() == pd.Timestamp("2026-10-19")


def test_outlier_ditandai():
    hari = []
    for i in range(13):
        hari += [pd.Timestamp("2026-01-05") + pd.Timedelta(weeks=i, days=d) for d in range(3) for _ in range(3 if i == 10 else 1)]
    m = mingguan(_kunjungan(hari), KAL_KOSONG)
    ispa = m[m.kelompok == "ispa"].set_index("minggu")
    assert ispa.outlier.sum() == 1 and ispa.loc[pd.Timestamp("2026-01-05") + pd.Timedelta(weeks=10), "outlier"]
    assert len(ispa) == 12  # minggu ke-13 tepi (3 hari) dibuang


def test_jumlah_sama_dengan_synth():
    s = generate(42, 60)
    m = mingguan(s.kunjungan, s.kalender)
    k = s.kunjungan.assign(minggu=minggu_iso(s.kunjungan.tanggal))
    k = k[k.minggu.isin(m.minggu)]
    assert m.jumlah.sum() == len(k)
    per = k.groupby(["kelompok", "minggu"]).size()
    got = m.dropna(subset=["jumlah"]).set_index(["kelompok", "minggu"]).jumlah
    got = got[got > 0].astype(int)
    assert got.sort_index().tolist() == per.sort_index().tolist()
    # tanpa kolom kelompok (baris DB) hasilnya sama
    assert mingguan(s.kunjungan.drop(columns="kelompok"), s.kalender).equals(m)


def test_pemakaian_harian_jakarta():
    mut = pd.DataFrame({
        "obat_id": [1, 1, 1, 1],
        "waktu": pd.to_datetime(["2026-10-31 17:00Z", "2026-10-31 16:00Z", "2026-11-01 02:00Z", "2026-11-01 02:00Z"]),
        "jenis": ["keluar_resep", "keluar_ruang", "masuk", "keluar_resep"],
        "jumlah": [-10, -5, 100, -3],
    })
    d = pemakaian_harian(mut)
    assert d.tanggal.tolist() == list(pd.to_datetime(["2026-10-31", "2026-11-01"]))  # 16:00Z masih 31 Okt WIB, 17:00Z sudah 1 Nov
    assert d.keluar_pelayanan.tolist() == [5, 13] and d.kebutuhan_nyata.tolist() == [5, 13]
    assert (d.tak_terlayani == 0).all()


def test_pemakaian_harian_tak_terlayani_menambah_kebutuhan_nyata():
    mut = pd.DataFrame({"obat_id": [1], "waktu": pd.to_datetime(["2026-11-01 02:00Z"]), "jenis": ["keluar_resep"], "jumlah": [-10]})
    tak = pd.DataFrame({"obat_id": [1, 1, 2], "waktu": pd.to_datetime(["2026-11-01 03:00Z", "2026-11-01 04:00Z", "2026-11-01 04:00Z"]), "jumlah": [5.0, 2.0, 3.0]})
    d = pemakaian_harian(mut, tak).set_index("obat_id")
    assert d.loc[1, "tak_terlayani"] == 7 and d.loc[1, "kebutuhan_nyata"] == 17 and d.loc[1, "keluar_pelayanan"] == 10
    assert d.loc[2, "keluar_pelayanan"] == 0 and d.loc[2, "kebutuhan_nyata"] == 3  # hanya ada permintaan tak terlayani
