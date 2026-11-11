import re

_RENTANG = re.compile(r"^([A-Z])(\d{2})-([A-Z])?(\d{2})$")


def cocokkan(kode_icd10: str, aturan: dict[str, list[str]]) -> str | None:
    """Kunci kelompok pertama (urutan tabel) yang cocok; aturan: "J00-J06" (rentang kategori) atau awalan "R19.7"."""
    kode = kode_icd10.strip().upper()
    for kunci, pola_list in aturan.items():
        for pola in pola_list:
            rentang = _RENTANG.match(pola)
            if rentang:
                huruf, awal, _, akhir = rentang.groups()
                if kode[:1] == huruf and kode[1:3].isdigit() and int(awal) <= int(kode[1:3]) <= int(akhir):
                    return kunci
            elif kode.startswith(pola):
                return kunci
    return None


# Urutan tabel = prioritas. Salinan awalan datar: KELOMPOK di web/src/db/seed/data.ts dan worker/tests/conftest.py.
ATURAN_BAWAAN = {
    "ispa": ["J00-J06", "J09-J11", "J20-J22", "J30", "J45", "R05"],
    "lambung": ["K21", "K25-K31", "R10", "R11"],
    "diare": ["A00-A09", "K52", "R19.7"],
    "kulit": ["B00-B02", "B35-B37", "B85-B86", "L00-L99"],
    "nyeri": ["R50-R53", "R42", "M25", "M54", "M79", "G43-G44"],
    "anemia_haid": ["D50-D64", "N91-N94"],
    "luka": ["S00-S99", "T00-T14", "T30", "Z48"],
    "gigi": ["K00-K14"],
    "kronis": ["E10-E14", "E78", "E79", "I10-I15", "Z76.0"],
}
