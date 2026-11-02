import re

from tools.backtest.report import tulis
from tools.synth.generate import GRUP

HEADER_MODEL = "| Group | Model | WAPE h1–4 | Cakupan 80% | vs snaive | Chosen |"
HEADER_POLICY = "| Policy | Stock-out days | Unmet units | Expired Rp | Avg stock Rp | Orders |"


def test_report_enam_kelompok(tmp_path):  # AC-AI-2; weeks=60 -> snaive tak layak, tetap harus lengkap
    out = tmp_path / "r.md"
    tulis(seed=1, weeks=60, out=out)
    teks = out.read_text(encoding="utf-8")
    assert HEADER_MODEL in teks and HEADER_POLICY in teks
    assert not re.search(r"\bnan\b|\binf\b", teks, re.I)
    for g in GRUP.values():
        baris = [b for b in teks.splitlines() if b.startswith(f"| {g['nama']} |")]
        assert baris and sum("✓" in b for b in baris) == 1
