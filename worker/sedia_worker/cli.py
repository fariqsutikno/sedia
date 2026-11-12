import argparse
import sys
from datetime import date, timedelta
from pathlib import Path
from uuid import UUID

import pandas as pd
from sqlalchemy.engine import Engine

from sedia_worker import jadwal_job, simpan
from sedia_worker.config import ZONA_JAKARTA, muat
from sedia_worker.db import mesin
from tools.synth.generate import generate
from tools.synth.kalender_stdi import kalender_stdi

SEED_CONTOH = 42
MINGGU_CONTOH = 156  # 3 tahun: snaive layak diuji ulang, jadi kartu akurasi punya pembanding "Cara lama"


# Kolom kategori di log klinik berupa teks bebas dan pernah memuat catatan pribadi; hanya himpunan tertutup ini yang boleh masuk database.
KATEGORI_PASIEN_DIKENAL = ("mahasiswa", "pegawai")
KATEGORI_PASIEN_LAIN = "lainnya"


def kategori_tertutup(mentah: object) -> str:
    nilai = str(mentah).strip().lower()
    return nilai if nilai in KATEGORI_PASIEN_DIKENAL else KATEGORI_PASIEN_LAIN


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


def mulai_replika(pertama_nyata: date, minggu: int) -> date:
    """Senin `minggu` minggu sebelum minggu kunjungan nyata pertama: replika berakhir Minggu sebelum minggu itu.
    Minggu nyata pertama bisa parsial (log mulai di tengah minggu); replika tidak menutupinya."""
    return pertama_nyata - timedelta(days=pertama_nyata.weekday()) - timedelta(weeks=minggu)


def isi_contoh(engine: Engine, klinik: str, run_date: date | None = None, minggu: int = MINGGU_CONTOH,
               profil: str = "kampus", log_nyata: Path | None = None) -> None:
    """Riwayat replika; dengan log_nyata minggu replika berakhir tepat sebelum minggu kunjungan nyata pertama,
    lalu kunjungan nyata ditambahkan (tetap sumber 'contoh': klinik ini mode demo)."""
    klinik_id = _klinik_contoh(engine, klinik)
    nyata, mulai = None, None
    if log_nyata:
        with engine.connect() as c:
            if simpan.ada_riwayat(c, "riwayat_kunjungan", klinik_id):
                sys.exit("Riwayat klinik ini sudah terisi; kosongkan dulu sebelum memuat log nyata")
        nyata = pd.read_csv(log_nyata / "kunjungan.csv", usecols=["tanggal", "kode_icd10", "kategori_pasien"])
        nyata["kategori_pasien"] = nyata["kategori_pasien"].map(kategori_tertutup)  # teks diagnosis asli sengaja tidak dimuat
        pertama = pd.to_datetime(nyata["tanggal"]).min().date()
        mulai = mulai_replika(pertama, minggu)
    sintetis = generate(SEED_CONTOH, minggu, mulai, profil)
    kunjungan = sintetis.kunjungan.assign(sumber="contoh")
    if nyata is not None:
        kunjungan = pd.concat([kunjungan, nyata.assign(sumber="contoh")], ignore_index=True)
    kalender = sintetis.kalender
    if profil == "stdi":  # kejadian ke depan diperlukan perkiraan, jadi satu tahun lewat data terakhir
        tgl = pd.to_datetime(kunjungan["tanggal"])
        kalender = kalender_stdi(tgl.min().year, tgl.max().year + 1)
    with engine.begin() as c:
        for nama, tabel_sintetis, kolom in (
                ("riwayat_kunjungan", kunjungan, ["tanggal", "kode_icd10", "penjamin", "sumber", "teks_asli", "kategori_pasien"]),
                ("kalender_kejadian", kalender, ["nama", "kode_jenis", "mulai", "selesai", "berulang", "tutup"])):
            if simpan.ada_riwayat(c, nama, klinik_id):
                if nama == "riwayat_kunjungan":
                    print("Riwayat klinik ini sudah terisi; data contoh tidak dimuat ulang.")
                continue
            salinan = tabel_sintetis.reindex(columns=kolom)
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
    contoh = sub.add_parser("isi-contoh", help="isi riwayat contoh lalu jalankan agregasi, uji_ulang, perkiraan")
    contoh.add_argument("--klinik", required=True, help="uuid atau 'auto'")
    contoh.add_argument("--profil", choices=["kampus", "umum", "stdi"], default="kampus")
    contoh.add_argument("--log-nyata", type=Path, help="folder keluaran tools/impor/log_pengeluaran.py")
    sub.add_parser("jalankan", help="jalankan satu job untuk semua klinik").add_argument("job", choices=jadwal_job.JOB)
    args = parser.parse_args(argv)
    engine = mesin(muat().database_url)
    if args.perintah == "isi-contoh":
        isi_contoh(engine, args.klinik, profil=args.profil, log_nyata=args.log_nyata)
    else:
        for ringkasan in jadwal_job.jalankan_semua(engine, args.job):
            print(ringkasan)
