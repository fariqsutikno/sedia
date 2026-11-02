import argparse
import sys
from datetime import date

import pandas as pd
from sqlalchemy import text
from sqlalchemy.engine import Engine

from sedia_worker import jobs
from sedia_worker.config import muat
from sedia_worker.db import mesin, tabel
from tools.synth.generate import generate

SEED_CONTOH = 42
MINGGU_CONTOH = 156  # 3 tahun: snaive layak diuji ulang, jadi kartu akurasi punya pembanding "Cara lama"


def _klinik_contoh(engine: Engine, klinik: str) -> str:
    with engine.connect() as c:
        if klinik == "auto":
            ids = [r[0] for r in c.execute(text("SELECT id FROM klinik"))]
            if len(ids) != 1:
                sys.exit(f"--klinik auto butuh tepat satu klinik, ditemukan {len(ids)}")
            klinik = str(ids[0])
        mode = c.execute(text("SELECT mode_data::text FROM klinik WHERE id = :k"), {"k": klinik}).scalar()
    if mode != "contoh":
        sys.exit(f"isi-contoh hanya untuk klinik mode_data='contoh' (klinik ini: {mode})")
    return klinik


def isi_contoh(engine: Engine, klinik: str, run_date: date | None = None, minggu: int = MINGGU_CONTOH) -> None:
    kid = _klinik_contoh(engine, klinik)
    s = generate(SEED_CONTOH, minggu)
    with engine.begin() as c:
        for nama, df, kolom in (("riwayat_kunjungan", s.kunjungan.assign(sumber="contoh"), ["tanggal", "kode_icd10", "penjamin", "sumber"]),
                                ("kalender_kejadian", s.kalender, ["nama", "kode_jenis", "mulai", "selesai", "berulang", "tutup"])):
            if c.execute(text(f"SELECT 1 FROM {nama} WHERE klinik_id = :k LIMIT 1"), {"k": kid}).first():
                continue
            d = df[kolom].copy()
            for k in ("tanggal", "mulai", "selesai"):
                if k in d:
                    d[k] = pd.to_datetime(d[k]).dt.date
            c.execute(tabel(engine, nama).insert(), [{"klinik_id": kid, **r} for r in d.astype(object).where(d.notna(), None).to_dict("records")])
    run_date = run_date or jobs.hari_ini(engine)
    for job in ("agregasi", "uji_ulang", "perkiraan"):
        jobs.jalankan(engine, job, kid, run_date)


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(prog="sedia-worker", description="SEDIA worker AI")
    sub = p.add_subparsers(dest="perintah", required=True)
    sub.add_parser("isi-contoh", help="isi riwayat contoh lalu jalankan agregasi, uji_ulang, perkiraan").add_argument(
        "--klinik", required=True, help="uuid atau 'auto'")
    sub.add_parser("jalankan", help="jalankan satu job untuk semua klinik").add_argument("job", choices=jobs.JOB)
    a = p.parse_args(argv)
    engine = mesin(muat().database_url)
    if a.perintah == "isi-contoh":
        isi_contoh(engine, a.klinik)
    else:
        for h in jobs.jalankan_semua(engine, a.job):
            print(h)
