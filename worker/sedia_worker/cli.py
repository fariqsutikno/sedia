import argparse
import sys
from datetime import date
from uuid import UUID

import pandas as pd
from sqlalchemy.engine import Engine

from sedia_worker import jadwal_job, simpan
from sedia_worker.config import ZONA_JAKARTA, muat
from sedia_worker.db import mesin
from tools.synth.generate import generate

SEED_CONTOH = 42
MINGGU_CONTOH = 156  # 3 tahun: snaive layak diuji ulang, jadi kartu akurasi punya pembanding "Cara lama"


def _klinik_contoh(engine: Engine, klinik: str) -> UUID:
    if klinik == "auto":
        semua = simpan.semua_klinik(engine)
        if len(semua) != 1:
            sys.exit(f"--klinik auto butuh tepat satu klinik, ditemukan {len(semua)}")
        klinik_id = semua[0]
    else:
        klinik_id = UUID(klinik)
    mode = simpan.mode_data_klinik(engine, klinik_id)
    if mode != "contoh":
        sys.exit(f"isi-contoh hanya untuk klinik mode_data='contoh' (klinik ini: {mode})")
    return klinik_id


def isi_contoh(engine: Engine, klinik: str, run_date: date | None = None, minggu: int = MINGGU_CONTOH) -> None:
    klinik_id = _klinik_contoh(engine, klinik)
    sintetis = generate(SEED_CONTOH, minggu)
    with engine.begin() as c:
        for nama, tabel_sintetis, kolom in (
                ("riwayat_kunjungan", sintetis.kunjungan.assign(sumber="contoh"), ["tanggal", "kode_icd10", "penjamin", "sumber"]),
                ("kalender_kejadian", sintetis.kalender, ["nama", "kode_jenis", "mulai", "selesai", "berulang", "tutup"])):
            if simpan.ada_riwayat(c, nama, klinik_id):
                continue
            salinan = tabel_sintetis[kolom].copy()
            for kolom_tanggal in ("tanggal", "mulai", "selesai"):
                if kolom_tanggal in salinan:
                    salinan[kolom_tanggal] = pd.to_datetime(salinan[kolom_tanggal]).dt.date
            simpan.tambah_riwayat(c, nama, klinik_id, salinan.astype(object).where(salinan.notna(), None).to_dict("records"))
    run_date = run_date or simpan.hari_ini(engine, ZONA_JAKARTA)
    for job in ("agregasi", "uji_ulang", "perkiraan"):
        jadwal_job.jalankan(engine, job, klinik_id, run_date)


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="sedia-worker", description="SEDIA worker AI")
    sub = parser.add_subparsers(dest="perintah", required=True)
    sub.add_parser("isi-contoh", help="isi riwayat contoh lalu jalankan agregasi, uji_ulang, perkiraan").add_argument(
        "--klinik", required=True, help="uuid atau 'auto'")
    sub.add_parser("jalankan", help="jalankan satu job untuk semua klinik").add_argument("job", choices=jadwal_job.JOB)
    args = parser.parse_args(argv)
    engine = mesin(muat().database_url)
    if args.perintah == "isi-contoh":
        isi_contoh(engine, args.klinik)
    else:
        for ringkasan in jadwal_job.jalankan_semua(engine, args.job):
            print(ringkasan)
