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
