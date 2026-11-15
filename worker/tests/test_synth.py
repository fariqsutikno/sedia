import subprocess
import sys
from datetime import date
from pathlib import Path

import pandas as pd
import pytest

from sedia_worker.kelompok import ATURAN_BAWAAN, cocokkan
from tools.synth.generate import GRUP, generate
from tools.synth.kalibrasi_stdi import muat_kalibrasi_stdi
from tools.synth.resep import OBAT_STDI, resep_stdi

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
    assert (k.kode_icd10.map(lambda c: cocokkan(c, ATURAN_BAWAAN)) == k.kelompok).all()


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


@pytest.fixture(scope="module")
def stdi156():
    return generate(42, 156, profil="stdi")


def _mingguan(s, kelompok=None):
    k = s.kunjungan if kelompok is None else s.kunjungan[s.kunjungan.kelompok == kelompok]
    minggu = pd.to_datetime(k.tanggal).dt.to_period("W-SUN").dt.start_time
    return minggu.value_counts().sort_index()


def _minggu_polos(s, mingguan):
    """Minggu tanpa hari kejadian kalender dan tanpa baris wabah."""
    kejadian = set(pd.to_datetime(s.wabah.minggu))
    for r in s.kalender.itertuples():
        kejadian |= {m.to_period("W-SUN").start_time for m in pd.date_range(r.mulai, r.selesai)}
    return mingguan[~mingguan.index.isin(kejadian)]


def test_stdi_ispa_polos_dekat_base(stdi156):
    s = stdi156
    base = muat_kalibrasi_stdi()["kelompok"]["ispa"]["base_per_minggu"]
    assert 0.8 * base <= _minggu_polos(s, _mingguan(s, "ispa")).mean() <= 1.2 * base


def test_stdi_libur_semester_turun(stdi156):
    s = stdi156
    total = _mingguan(s)
    wabah = set(pd.to_datetime(s.wabah.minggu))
    penuh = [
        m for r in s.kalender[s.kalender.nama.str.startswith("Libur semester")].itertuples()
        for m in pd.date_range(r.mulai, r.selesai, freq="W-MON")
        if m + pd.Timedelta(days=6) <= pd.Timestamp(r.selesai) and m not in wabah and m in total.index
    ]
    assert penuh and total[penuh].mean() < 0.4 * _minggu_polos(s, total).mean()


def test_stdi_buka_tujuh_hari_dan_obat_dikenal(stdi156):
    s = stdi156
    assert set(pd.to_datetime(s.kunjungan.tanggal).dt.day_of_week) == set(range(7))
    assert set(s.pemakaian.obat) <= set(OBAT_STDI)


def test_stdi_deterministik_dan_tanpa_kejadian():
    a, b = generate(7, 52, profil="stdi"), generate(7, 52, profil="stdi")
    for nama in ("kunjungan", "pemakaian", "kalender", "batch_awal", "pesanan", "wabah"):
        pd.testing.assert_frame_equal(getattr(a, nama), getattr(b, nama))
    assert not a.wabah.empty
    kosong = generate(7, 52, profil="stdi", tanpa_kejadian=True)
    assert kosong.kalender.empty and kosong.wabah.empty


def test_stdi_semua_obat_kalibrasi_punya_harga():
    obat = {o for daftar in muat_kalibrasi_stdi()["resep"].values() for o, _, _ in daftar}
    assert obat <= set(OBAT_STDI)
    assert {o for daftar in resep_stdi().values() for _, _, ol in daftar for o, _ in ol} == obat


def test_stdi_wabah_dari_episode_nyata(stdi156):
    s = stdi156
    nyata = {}
    for e in muat_kalibrasi_stdi()["wabah"]["episode"]:
        nyata.setdefault(e["kelompok"], set()).update(e["faktor_mingguan"])
    assert not s.wabah.empty and not s.wabah.duplicated(["minggu", "kelompok"]).any()
    assert all(r.faktor in nyata[r.kelompok] for r in s.wabah.itertuples())


def test_stdi_realistis(stdi156):
    s = stdi156
    kel = muat_kalibrasi_stdi()["kelompok"]
    # Banding dengan rata-rata nyata, bukan base: base = intersep GLM gabungan pada minggu tanpa kejadian (Q67), dan kelompok
    # berwabah/berpengali orientasi besar (diare: orientasi ×2,7) memang rata-ratanya jauh di atas base. Batas lama 1,5 × base
    # gagal untuk diare (1,63 × base) padahal replika = 0,97 × rata-rata 47 minggu nyata.
    nyata = pd.read_csv(Path(__file__).parent / "data/putri_mingguan.csv").groupby("kelompok").jumlah.mean()
    for kunci in kel:
        assert 0.8 <= _mingguan(s, kunci).sum() / 156 / nyata[kunci] <= 1.25, kunci
    assert _mingguan(s).max() <= 6 * sum(g["base_per_minggu"] for g in kel.values())
    p = s.pemakaian
    assert p.tak_terlayani.sum() <= 0.25 * (p.jumlah + p.tak_terlayani).sum()
