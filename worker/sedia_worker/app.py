import hmac
from contextlib import asynccontextmanager
from functools import lru_cache

from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

from sedia_worker import jadwal_job, ocr, simpan
from sedia_worker.config import ZONA_JAKARTA, muat
from sedia_worker.db import mesin

# (job, kolom cron): spec §14.1
JADWAL = [("agregasi", dict(hour=1, minute=0)), ("perkiraan", dict(hour=1, minute=30)),
          ("uji_ulang", dict(day_of_week="sun", hour=2, minute=0)), ("sapu_batch", dict(hour=3, minute=10))]


@lru_cache
def _mesin(url: str):
    return mesin(url)


def engine():
    return _mesin(muat().database_url)


@asynccontextmanager
async def umur(_: FastAPI):
    jadwal = BackgroundScheduler(timezone=ZONA_JAKARTA, job_defaults={"coalesce": True, "max_instances": 1})
    for job, cron in JADWAL:
        jadwal.add_job(jadwal_job.jalankan_semua, "cron", args=[engine(), job], id=job, **cron)
    jadwal.add_job(jadwal_job.jalankan_semua, "cron", args=[engine(), "sapu_batch"], id="sapu_batch_jam", minute=0)  # tiap jam: sapuan terlewat pulih
    jadwal.add_job(jadwal_job.jalankan_semua, args=[engine(), "sapu_batch"], id="sapu_batch_awal")  # sekali saat start
    jadwal.start()
    yield
    jadwal.shutdown(wait=False)


app = FastAPI(lifespan=umur)


def wajib_token(request: Request) -> None:
    diberi = request.headers.get("X-Sedia-Token", "")
    if not hmac.compare_digest(diberi.encode(), muat().worker_token.encode()):
        raise HTTPException(401, detail={"kode": "TIDAK_BERWENANG"})


async def galat_http(_: Request, e: HTTPException):
    body = e.detail if isinstance(e.detail, dict) else {"kode": "GALAT", "pesan": str(e.detail)}
    return JSONResponse(body, status_code=e.status_code)


app.add_exception_handler(HTTPException, galat_http)


@app.get("/sehat")
def sehat():
    return {"status": "ok"}


@app.post("/jobs/{job}/jalankan", dependencies=[Depends(wajib_token)])
def jalankan_job(job: str):
    if job not in jadwal_job.JOB:
        raise HTTPException(404, detail={"kode": "TIDAK_DITEMUKAN"})
    return {"job": job, "hasil": jadwal_job.jalankan_semua(engine(), job)}


@app.get("/jobs", dependencies=[Depends(wajib_token)])
def daftar_job():
    return simpan.job_terakhir_per_klinik(engine())


MAKS_BYTE_FOTO = 12_000_000  # sedikit di atas batas unggahan web


@app.post("/ocr", dependencies=[Depends(wajib_token)])
async def baca_ocr(request: Request):
    """Isi permintaan = byte foto (JPEG/PNG/WebP). Hanya baris teks yang kembali; foto tidak disimpan."""
    isi = await request.body()
    if len(isi) > MAKS_BYTE_FOTO:
        raise HTTPException(413, detail={"kode": "FOTO_TERLALU_BESAR"})
    try:
        return {"baris": await run_in_threadpool(ocr.baca_foto, isi)}
    except ocr.FotoRusakError:
        raise HTTPException(422, detail={"kode": "FOTO_RUSAK"}) from None
