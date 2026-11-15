
import pandas as pd
import pytest

from sedia_worker import simulasi
from tools.synth.generate import generate


@pytest.fixture(scope="module")
def synth():
    return generate(seed=7, weeks=60)


def _faktor(synth, nilai=1.0):
    mulai, akhir = simulasi.jendela(synth)
    return {k: {d: (nilai, None) for d in simulasi.tanggal_pesan(mulai, akhir)} for k in set(simulasi.kelompok_obat().values())}


def test_simulasi_konservasi(synth):
    mulai, akhir = simulasi.jendela(synth)
    p = synth.pemakaian
    p = p[pd.to_datetime(p.tanggal).dt.date >= mulai]
    total = float(p.jumlah.sum() + p.tak_terlayani.sum())
    for h in simulasi.jalankan(synth, _faktor(synth)):  # assert stok >= 0 ada di dalam putaran
        assert h.unit_terlayani + h.unit_tak_terlayani == pytest.approx(total)


def test_simulasi_sama_awal(synth):
    lama, sedia = simulasi.jalankan(synth, _faktor(synth, 1.2))
    assert lama.nilai_stok_awal == sedia.nilai_stok_awal > 0


def test_pesanan_mendesak_menambah_pesanan(synth, monkeypatch):
    dengan = simulasi.jalankan(synth, _faktor(synth))[1].jumlah_pesanan
    asli = simulasi.titik_pesan_dan_isi
    monkeypatch.setattr(simulasi, "titik_pesan_dan_isi", lambda *a, **k: (-1.0, asli(*a, **k)[1]))  # tak pernah mendesak
    tanpa = simulasi.jalankan(synth, _faktor(synth))[1].jumlah_pesanan
    assert dengan >= tanpa


def test_jarak_belanja_hemat():
    # Contoh dokumen: B = Rp 25.000, h = 20%, V = Rp 24 jt/tahun → ±37 hari
    assert simulasi.jarak_belanja_hemat(24_000_000) == 37
    assert simulasi.jarak_belanja_hemat(10**12) == simulasi.JARAK_BELANJA_MIN
    assert simulasi.jarak_belanja_hemat(0) == simulasi.JARAK_BELANJA_MAKS


def test_titik_pesan_normal():
    # Contoh Cara hitung: d 4, σd 2, L 3, σL 1, z 2,05, T 30 → cadangan 10,85; ROP 22,85; isi 142,85
    rop, isi = simulasi.titik_pesan_dan_isi(4, 2, 3, 1, 30, z=2.05)
    assert rop == pytest.approx(22.85, abs=0.01) and isi == pytest.approx(142.85, abs=0.01)


def test_titik_pesan_obat_jarang_poisson():
    rop, isi = simulasi.titik_pesan_dan_isi(0.1, 0.3, 3, 1.5, 30)  # 3,3 unit selama T+L
    assert float(rop).is_integer() and float(isi).is_integer() and 0 < rop <= isi < 10


def test_lantai_stok_minimum():
    rop, isi = simulasi.titik_pesan_dan_isi(0, 0, 3, 1.5, 30, stok_minimum=2)
    assert rop == 2 and isi >= 2


def test_sedia_99_tidak_lebih_sering_kosong_dari_cara_lama_dan_stok_lebih_kecil():
    from tools.backtest.report import _tabel_profil
    from tools.synth.generate import generate
    synth = generate(42, 156, profil="stdi")
    _, obat_tabel, resep = _tabel_profil("stdi")
    lama, sedia = simulasi.jalankan(synth, {}, 26, 2.33, obat_tabel, resep)
    assert sedia.hari_kosong <= lama.hari_kosong
    assert sedia.rata_nilai_stok < lama.rata_nilai_stok


def test_z_per_kelas_ven():
    assert simulasi.Z_VEN["V"] == pytest.approx(2.326, abs=0.001)
    assert simulasi.Z_VEN["E"] == pytest.approx(2.054, abs=0.001)
    assert simulasi.Z_VEN["N"] == pytest.approx(1.645, abs=0.001)


def test_kelas_ven_obat_sintetis_dikenal_dan_tak_dikenal_jadi_n():
    from tools.synth.resep import OBAT, OBAT_STDI, VEN_OBAT
    assert set(VEN_OBAT) <= set(OBAT) | set(OBAT_STDI)
    assert set(VEN_OBAT.values()) <= set(simulasi.LAYANAN_VEN)
    assert VEN_OBAT["Oralit"] == "V" and "Obat Tak Dikenal" not in VEN_OBAT  # tak tercantum -> KELAS_VEN_BAWAAN


def test_jalankan_z_ven_bawaan_dan_z_seragam(synth):
    faktor = _faktor(synth)
    ven = simulasi.jalankan(synth, faktor)[1]
    seragam_n = simulasi.jalankan(synth, faktor, z=simulasi.Z_VEN["N"])[1]
    assert "VEN" in ven.nama and "95%" in seragam_n.nama
    assert ven.rata_nilai_stok >= seragam_n.rata_nilai_stok  # V dan E menahan cadangan lebih besar daripada semua-N
