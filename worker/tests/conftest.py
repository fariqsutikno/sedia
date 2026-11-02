import os
import subprocess
import uuid
from pathlib import Path

import pytest
from sqlalchemy import text

from sedia_worker.db import mesin

WEB = Path(__file__).resolve().parents[2] / "web"
DEFAULT_TEST_URL = "postgres://sedia:sedia@localhost:55432/sedia_test"

# Mirrors KELOMPOK in web/src/db/seed/data.ts.
KELOMPOK = {
    "Batuk pilek (ISPA)": ["J00", "J01", "J02", "J03", "J04", "J05", "J06", "J20", "J21", "J22", "J30", "J45", "R05"],
    "Lambung": ["K21", "K25", "K26", "K27", "K28", "K29", "K30", "K31", "R10.1", "R11"],
    "Diare": ["A00", "A01", "A02", "A03", "A04", "A05", "A06", "A07", "A08", "A09", "K52", "R19.7"],
    "Kulit": ["B35", "B36", "B37", "B86", "L"],
    "Nyeri & demam": ["R50", "R51", "R52", "M54", "M79", "G43", "G44"],
    "Penyakit kronis": ["E10", "E11", "E12", "E13", "E14", "I10", "I11", "I12", "I13", "I14", "I15", "E78"],
}


@pytest.fixture(scope="session")
def engine():
    url = os.environ.get("DATABASE_URL_TEST", DEFAULT_TEST_URL)
    # Drizzle owns the schema: migrate (idempotent) once per session.
    subprocess.run(
        ["pnpm", "-C", str(WEB), "exec", "drizzle-kit", "migrate"],
        env={**os.environ, "DATABASE_URL": url}, check=True, capture_output=True,
    )
    e = mesin(url)
    yield e
    e.dispose()


@pytest.fixture
def klinik_id(engine):
    with engine.begin() as c:
        kid = uuid.uuid4()
        c.execute(text(
            "INSERT INTO klinik (id, klinik_id, nama, profil_fasilitas) VALUES (:k, :k, 'Klinik Uji', 'klinik_pratama')"
        ), {"k": kid})
        for urutan, (nama, prefixes) in enumerate(KELOMPOK.items()):
            c.execute(text(
                "INSERT INTO kelompok_penyakit (klinik_id, nama, kode_icd10_prefixes, urutan) VALUES (:k, :n, :p, :u)"
            ), {"k": kid, "n": nama, "p": prefixes, "u": urutan})
    yield kid
    with engine.begin() as c:
        c.execute(text("DELETE FROM kelompok_penyakit WHERE klinik_id = :k"), {"k": kid})
        c.execute(text("DELETE FROM klinik WHERE id = :k"), {"k": kid})
