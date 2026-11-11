import csv
import re
from importlib import resources

import pytest

from sedia_worker.diagnosa import kamus_bawaan, petakan


@pytest.mark.parametrize(
    ("teks", "kode", "cara"),
    [
        ("Gastritis", "K29.7", "persis"),
        ("OBS. FEBRIS", "R50.9", "persis"),
        ("faringitis, gastritis", "J02.9", None),
        ("commmon cold", "J00", "fuzzy"),
        ("disminorheae", "N94.6", "fuzzy"),
        ("nyeri radang", "J02.9", None),
        ("pusing ( bagian kepala belakang )", "R51", None),
        ("darah tinggi ( 152/87 mmhg )", "I10", None),
        # kunci terpanjang menang atas "darah tinggi" dan "stok habis"
        ("minta obat darah tinggi karena stock habis", "Z76.0", None),
    ],
)
def test_petakan(teks, kode, cara):
    hasil = petakan(teks, kamus_bawaan())
    assert hasil.kode_icd10 == kode
    if cara:
        assert hasil.cara == cara


def test_bukan_kunjungan():
    hasil = petakan("stok p3k habis dan diisi kembali", kamus_bawaan())
    assert hasil.bukan_kunjungan is True
    assert hasil.kode_icd10 is None


def test_teks_tak_dikenal_tidak_ditebak():
    hasil = petakan("membersihkan pindahan ruangan klinik", kamus_bawaan())
    assert hasil.cara == "belum"
    assert hasil.kode_icd10 is None


@pytest.mark.parametrize("teks", ["", None, "   "])
def test_teks_kosong(teks):
    assert petakan(teks, kamus_bawaan()).cara == "kosong"


def test_kamus_utuh():
    berkas = resources.files("sedia_worker") / "data" / "kamus_diagnosa.csv"
    baris = list(csv.DictReader(berkas.read_text(encoding="utf-8").splitlines()))
    kunci = [b["kunci"] for b in baris]
    assert len(kunci) == len(set(kunci))
    for b in baris:
        assert not b["icd10"] or re.fullmatch(r"[A-Z]\d{2}(\.\d)?", b["icd10"])
