from datetime import date

import pytest

from sedia_worker.fitur import JENIS_KEJADIAN
from tools.synth.generate import KOLOM
from tools.synth.kalender_stdi import kalender_stdi


def _baris(kal, nama):
    return [(r.mulai, r.selesai) for r in kal.itertuples() if r.nama == nama]


def test_kolom_dan_urutan():
    kal = kalender_stdi(2023, 2027)
    assert list(kal.columns) == KOLOM["kalender"]
    assert kal.mulai.is_monotonic_increasing
    assert not kal.berulang.any() and not kal.tutup.any()


def test_tanggal_nyata_2025_2026():
    kal = kalender_stdi(2025, 2026)
    assert _baris(kal, "UAS ganjil")[1:] == [(date(2025, 12, 29), date(2026, 1, 10)), (date(2026, 12, 28), date(2027, 1, 9))]
    assert _baris(kal, "Libur Ramadan & Idul Fitri")[-1] == (date(2026, 3, 9), date(2026, 3, 28))
    assert _baris(kal, "Pekan Idul Adha") == [(date(2026, 5, 25), date(2026, 5, 30))]
    assert _baris(kal, "PKKMB") == [(date(2025, 8, 25), date(2025, 8, 29)), (date(2026, 8, 24), date(2026, 8, 28))]
    assert _baris(kal, "Awal kuliah ganjil") == [(date(2025, 9, 8), date(2025, 9, 27)), (date(2026, 9, 7), date(2026, 9, 26))]
    assert (date(2026, 7, 13), date(2026, 8, 29)) in _baris(kal, "Libur semester genap")


def test_tanggal_nyata_2026_2027():
    kal = kalender_stdi(2027, 2027)
    assert _baris(kal, "Libur semester ganjil") == [(date(2027, 1, 11), date(2027, 1, 30))]
    assert _baris(kal, "Awal kuliah genap") == [(date(2027, 2, 8), date(2027, 2, 27))]
    assert _baris(kal, "Libur Ramadan & Idul Fitri") == [(date(2027, 3, 1), date(2027, 3, 20))]
    assert _baris(kal, "Pekan Idul Adha") == [(date(2027, 5, 14), date(2027, 5, 20))]
    assert _baris(kal, "UAS genap") == [(date(2027, 6, 28), date(2027, 7, 10))]
    assert _baris(kal, "Libur semester genap") == [(date(2027, 7, 12), date(2027, 8, 28))]
    assert _baris(kal, "PKKMB") == [(date(2027, 8, 23), date(2027, 8, 27))]


def test_libur_ramadan_tahun_turunan_mengikuti_ramadan():
    assert _baris(kalender_stdi(2024, 2024), "Libur Ramadan & Idul Fitri") == [(date(2024, 3, 30), date(2024, 4, 18))]


def test_tahun_tanpa_ramadan_gagal_dengan_tahun_yang_hilang():
    with pytest.raises(ValueError, match=r"hanya tersedia untuk tahun 2022–2028; diminta 2021"):
        kalender_stdi(2021, 2021)


def test_tanpa_uts_dan_jenis_dikenal():
    kal = kalender_stdi(2023, 2027)
    assert not kal[kal.nama.str.startswith("UTS")].shape[0]
    assert set(kal.kode_jenis) <= set(JENIS_KEJADIAN) | {"musim_hujan"}
