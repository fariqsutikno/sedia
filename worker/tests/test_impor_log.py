from datetime import date, datetime

import pytest
from openpyxl import Workbook

from sedia_worker.diagnosa import kamus_bawaan
from tools.impor.log_pengeluaran import baca_log

HEADER = ["TANGGAL", "KETERANGAN", "PASIEN", "ID", "OBAT", "MUTASI MASUK", "MUTASI KELUAR", "SISA STOCK", "DIAGNOSA"]
NAMA_INVENTARIS = "Budi Rahasia"
NAMA_SEMUA = {"Ani Contoh", "Budi Rahasia", "Cici Contoh", "Dedi Contoh", "Eka Contoh"}
H1, H2 = datetime(2025, 3, 3), datetime(2025, 3, 4)


@pytest.fixture
def berkas(tmp_path):
    wb = Workbook()
    ws = wb.active
    ws.title = "Laporan Pengeluaran Obat"
    ws.append(HEADER)
    ws.append([])
    ws.append([H1, "Mahasiswa", "Ani Contoh", 1, "Paracetamol", None, 10, 90, "Common cold"])
    ws.append([H1, "Mahasiswa", "Ani Contoh", 1, "CTM", None, 5, 80, None])  # diagnosis kosong di baris kedua
    ws.append([H1, "Pegawai", "Cici Contoh", 2, "Antasida", None, 6, 70, "gastritis"])
    ws.append([H2, "Tamu", "Dedi Contoh", 3, "Plester", None, 2, 60, "kotak p3k"])
    ws.append([H2, "Mahasiswa", "Eka Contoh", 4, "Obat X", None, 3, 50, "zzqqxx sakit aneh"])
    ws.append([H2, "Mahasiswa", "Eka Contoh", 4, "Obat Y", None, 3, 50, "zzqqxx sakit aneh"])
    ws.append([H2, "Inventory", None, None, "Paracetamol", 100, None, 150, None])  # stok masuk
    ws.append(["bukan tanggal", "Mahasiswa", NAMA_INVENTARIS, 5, "CTM", None, 1, 40, "flu"])
    ws.append([H2, "Harian Lepas", "Ani Contoh", 6, "Vitamin", None, 1, 30, None])  # diagnosis kosong
    tensi = wb.create_sheet("Tensi")
    tensi.append(["Rahasia Tensi", 120])
    path = tmp_path / "log.xlsx"
    wb.save(path)
    return path


@pytest.fixture
def log(berkas):
    return baca_log(berkas, kamus_bawaan())


def test_dua_obat_satu_pasien_satu_kunjungan(log):
    kunj = log.kunjungan[(log.kunjungan.tanggal == date(2025, 3, 3)) & (log.kunjungan.kode_icd10 == "J00")]
    assert len(kunj) == 1
    assert kunj.iloc[0].teks_asli == "Common cold"
    assert kunj.iloc[0].kategori_pasien == "Mahasiswa"
    assert (log.pemakaian.tanggal == date(2025, 3, 3)).sum() == 3
    assert set(log.pemakaian[log.pemakaian.obat.isin(["Paracetamol", "CTM"])].kode_icd10) == {"J00"}


def test_nonklinis_bukan_kunjungan(log):
    assert "Plester" in set(log.pemakaian.obat)
    assert log.pemakaian[log.pemakaian.obat == "Plester"].iloc[0].kode_icd10 == ""
    assert not (log.kunjungan.teks_asli == "kotak p3k").any()


def test_laporan_belum_terpetakan(log):
    assert log.belum_terpetakan.to_dict("records") == [{"teks_asli": "zzqqxx sakit aneh", "jumlah_baris": 2}]
    assert not (log.kunjungan.teks_asli == "zzqqxx sakit aneh").any()


def test_tanpa_nama(log):
    for frame in (log.kunjungan, log.pemakaian, log.belum_terpetakan):
        assert "pasien" not in frame.columns
        assert not frame.astype(str).isin(NAMA_SEMUA).any(axis=None)


def test_hanya_baris_pengeluaran_bertanggal(log):
    assert log.ringkasan["baris"] == 7  # stok masuk dan baris tanpa tanggal dilewati
    assert set(log.pemakaian.columns) == {"tanggal", "obat", "jumlah", "kode_icd10"}


def test_ringkasan_berjumlah_baris(log):
    r = log.ringkasan
    assert r["persis"] + r["memuat"] + r["fuzzy"] + r["kosong"] + r["belum"] + r["bukan_kunjungan"] == r["baris"]
    assert (r["kunjungan"], r["belum"], r["bukan_kunjungan"], r["kosong"]) == (2, 2, 1, 1)
