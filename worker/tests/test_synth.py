import subprocess
import sys
from datetime import date

import pandas as pd

from sedia_worker.kelompok import cocokkan
from tools.synth.generate import GRUP, generate

# §14.2 dalam urutan tabel
ATURAN = {
    "ispa": ["J00-J06", "J20-J22", "J30", "J45", "R05"],
    "lambung": ["K21", "K25-K31", "R10.1", "R11"],
    "diare": ["A00-A09", "K52", "R19.7"],
    "kulit": ["B35-B37", "B86", "L"],
    "nyeri": ["R50-R52", "M54", "M79", "G43-G44", "R51"],
    "kronis": ["E10-E14", "I10-I15", "E78"],
}
HARI_INI = date(2026, 11, 2)


def _rasio_musim(s, kelompok="ispa"):
    k = s.kunjungan[s.kunjungan.kelompok == kelompok].copy()
    k["minggu"] = pd.to_datetime(k.tanggal).dt.to_period("W-SUN").dt.start_time
    mingguan = k.groupby("minggu").size()
    libur = s.kalender[s.kalender.kode_jenis == "libur_akademik"]
    buang = set()
    for _, r in libur.iterrows():
        for m in pd.date_range(pd.Timestamp(r.mulai) - pd.Timedelta(days=6), pd.Timestamp(r.selesai)):
            buang.add(m.to_period("W-SUN").start_time)
    buang |= set(pd.to_datetime(s.wabah.minggu))
    mingguan = mingguan[~mingguan.index.isin(buang)]
    hujan = mingguan.index.month.isin([11, 12, 1, 2, 3])
    return mingguan[hujan].mean() / mingguan[~hujan].mean()


def test_deterministik():
    a, b = generate(42, 156), generate(42, 156)
    for nama in ("kunjungan", "pemakaian", "kalender", "batch_awal", "pesanan"):
        pd.testing.assert_frame_equal(getattr(a, nama), getattr(b, nama))


def test_enam_kelompok_dan_rentang():
    s = generate(42, 156)
    assert set(s.kunjungan.kelompok) == set(GRUP) and len(GRUP) == 6
    tanggal = pd.to_datetime(s.kunjungan.tanggal).dt.date
    assert tanggal.min() == date(2023, 11, 6) and tanggal.max() < HARI_INI
    assert generate(1, 4, mulai=date(2025, 1, 6)).kunjungan.tanggal.min() == date(2025, 1, 6)


def test_musim_hujan_ispa():
    assert 1.15 <= _rasio_musim(generate(42, 156, profil="umum")) <= 1.35


def test_tanpa_kejadian():
    # NegBin k=8 membuat rasio satu seed bergoyang ~6%; rata-ratakan beberapa seed
    runs = [generate(seed, 156, profil="umum", tanpa_kejadian=True) for seed in (42, 43, 44)]
    assert all(s.kalender.empty and s.wabah.empty for s in runs)
    assert 0.9 <= sum(_rasio_musim(s) for s in runs) / len(runs) <= 1.1


def test_icd_sesuai_kelompok():
    k = generate(42, 52).kunjungan
    assert (k.kode_icd10.map(lambda c: cocokkan(c, ATURAN)) == k.kelompok).all()


def test_pemakaian_dan_stok():
    s = generate(42, 52)
    assert (s.pemakaian.jumlah >= 0).all() and s.pemakaian.tak_terlayani.sum() > 0
    assert not s.batch_awal.empty and not s.pesanan.empty


def test_csv_cli(tmp_path):
    subprocess.run([sys.executable, "-m", "tools.synth.generate", "--seed", "1", "--weeks", "8", "--out", str(tmp_path)], check=True)
    kolom = {
        "kunjungan": ["tanggal", "kode_icd10", "kelompok", "penjamin"],
        "pemakaian": ["tanggal", "obat", "jumlah", "tak_terlayani"],
        "kalender": ["nama", "kode_jenis", "mulai", "selesai", "berulang", "tutup"],
        "batch_awal": ["obat", "no_batch", "ed", "jumlah", "harga_beli"],
        "pesanan": ["tanggal", "obat", "jumlah", "pemasok", "datang"],
    }
    assert sorted(p.name for p in tmp_path.iterdir()) == sorted(f"{n}.csv" for n in kolom)
    for n, cols in kolom.items():
        assert list(pd.read_csv(tmp_path / f"{n}.csv").columns) == cols
