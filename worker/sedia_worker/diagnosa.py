"""Memetakan teks diagnosis bebas ke kode ICD-10 lewat kamus bawaan (AI-0)."""

import csv
import re
from dataclasses import dataclass
from difflib import get_close_matches
from functools import cache
from importlib import resources
from typing import Literal

AMBANG_FUZZY = 0.8
AWALAN_DIBUANG = re.compile(r"^(obs|observasi|susp|post)\b\s*")
PEMISAH_KETERANGAN = re.compile(r"[,+/(]")

CaraPeta = Literal["persis", "memuat", "fuzzy", "kosong", "belum"]


@dataclass(frozen=True)
class HasilPeta:
    kode_icd10: str | None  # None bila kosong/belum, atau kunci berarti bukan kunjungan
    cara: CaraPeta
    kunci: str | None
    bukan_kunjungan: bool


@cache
def kamus_bawaan() -> dict[str, str]:
    """kunci -> kode ICD-10; "" berarti bukan kunjungan."""
    berkas = resources.files("sedia_worker") / "data" / "kamus_diagnosa.csv"
    baris = csv.DictReader(berkas.read_text(encoding="utf-8").splitlines())
    return {b["kunci"]: b["icd10"] for b in baris}


def normalkan(teks: str) -> str:
    bersih = " ".join(teks.lower().replace(".", " ").split())
    bersih = AWALAN_DIBUANG.sub("", bersih)
    return " ".join(PEMISAH_KETERANGAN.split(bersih)[0].split())


def _hasil(kamus: dict[str, str], kunci: str, cara: CaraPeta) -> HasilPeta:
    kode = kamus[kunci]
    return HasilPeta(kode or None, cara, kunci, bukan_kunjungan=not kode)


def petakan(teks: str | None, kamus: dict[str, str]) -> HasilPeta:
    if not teks or not teks.strip():
        return HasilPeta(None, "kosong", None, False)
    bersih = normalkan(teks)
    if bersih in kamus:
        return _hasil(kamus, bersih, "persis")
    penuh = " ".join(teks.lower().split())
    for kunci in sorted(kamus, key=len, reverse=True):
        if re.search(rf"\b{re.escape(kunci)}\b", penuh):
            return _hasil(kamus, kunci, "memuat")
    mirip = get_close_matches(bersih, list(kamus), 1, AMBANG_FUZZY)
    if mirip:
        return _hasil(kamus, mirip[0], "fuzzy")
    return HasilPeta(None, "belum", None, False)
