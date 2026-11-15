"""Pembaca tunggal kalibrasi_stdi.json (agregat klinik, tanpa data pasien)."""
import json
from functools import cache
from pathlib import Path

BERKAS = Path(__file__).with_name("kalibrasi_stdi.json")


@cache
def muat_kalibrasi_stdi() -> dict:
    return json.loads(BERKAS.read_text())
