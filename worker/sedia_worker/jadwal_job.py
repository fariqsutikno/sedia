"""Pencatatan job_run dan pemanggilan job per klinik. Isi tiap job ada di jobs.py."""
from datetime import date
from uuid import UUID

from sqlalchemy.engine import Engine

from sedia_worker import jobs, simpan
from sedia_worker.config import ZONA_JAKARTA

MAKS_GALAT = 500
JOB_LINTAS_KLINIK = "sapu_batch"  # satu panggilan web menyapu semua klinik; dicatat atas klinik pertama
JOB_BADAN = {"agregasi": jobs.job_agregasi, "perkiraan": jobs.job_perkiraan,
             "uji_ulang": jobs.job_uji_ulang, "sapu_batch": jobs.job_sapu_batch}
JOB = tuple(JOB_BADAN)


def jalankan(engine: Engine, job: str, klinik_id: UUID, run_date: date) -> int:
    try:
        simpan.catat_job_mulai(engine, klinik_id, job, run_date)
    except Exception:
        return 0  # DB tak terjangkau: tak ada tempat mencatat; jalankan tak pernah melempar
    try:
        baris, status, galat = JOB_BADAN[job](engine, klinik_id, run_date), "berhasil", None
    except Exception as e:
        baris, status, galat = None, "gagal", (f"{type(e).__name__}: {e}")[:MAKS_GALAT]
    simpan.catat_job_selesai(engine, klinik_id, job, run_date, status, baris, galat)
    return baris or 0


def jalankan_semua(engine: Engine, job: str, run_date: date | None = None) -> list[dict]:
    run_date = run_date or simpan.hari_ini(engine, ZONA_JAKARTA)
    ringkasan_run = []
    klinik = simpan.semua_klinik(engine)
    for klinik_id in klinik[:1] if job == JOB_LINTAS_KLINIK else klinik:
        jalankan(engine, job, klinik_id, run_date)
        status = simpan.status_job(engine, klinik_id, job, run_date)
        # tanpa baris job_run: pencatatan gagal, jangan melempar
        ringkasan_run.append({"klinik_id": str(klinik_id), "status": status[0] if status else "gagal", "baris": status[1] if status else 0})
    return ringkasan_run
