import re

_RENTANG = re.compile(r"^([A-Z])(\d{2})-([A-Z])?(\d{2})$")


def cocokkan(kode_icd10: str, aturan: dict[str, list[str]]) -> str | None:
    """Kunci kelompok pertama (urutan tabel) yang cocok; aturan: "J00-J06" (rentang kategori) atau awalan "R10.1"."""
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


# Bawaan §14.2 (urutan tabel = prioritas). Tabel kelompok_penyakit di DB bisa menggantinya.
ATURAN_BAWAAN = {
    "ispa": ["J00-J06", "J20-J22", "J30", "J45", "R05"],
    "lambung": ["K21", "K25-K31", "R10.1", "R11"],
    "diare": ["A00-A09", "K52", "R19.7"],
    "kulit": ["B35-B37", "B86", "L00-L99"],
    "nyeri": ["R50-R52", "M54", "M79", "G43-G44", "R51"],
    "kronis": ["E10-E14", "I10-I15", "E78"],
}
