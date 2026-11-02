from datetime import date

import httpx
import pytest
from sqlalchemy import text

from sedia_worker import jadwal_job, jobs

HARI = date(2026, 11, 2)
TOKEN = "rahasia-uji"


@pytest.fixture(autouse=True)
def env(monkeypatch):
    monkeypatch.setenv("SEDIA_WORKER_TOKEN", TOKEN)
    monkeypatch.setenv("SEDIA_WEB_URL", "http://web.test")
    monkeypatch.setenv("DATABASE_URL", "x")


def _status(engine, klinik_id):
    with engine.connect() as c:
        return c.execute(text("SELECT status, galat FROM job_run WHERE klinik_id = :k AND job = 'sapu_batch' AND run_date = :d"),
                         {"k": klinik_id, "d": HARI}).one()


def _palsu(monkeypatch, handler):
    def post(url, **kw):
        with httpx.Client(transport=httpx.MockTransport(handler)) as c:
            return c.post(url, **kw)
    monkeypatch.setattr(jobs.httpx, "post", post)


def test_sapu_berhasil(engine, klinik_id, monkeypatch):
    lihat = {}
    def handler(req):
        lihat["token"], lihat["path"] = req.headers["x-sedia-token"], req.url.path
        return httpx.Response(200, json={"ok": True})
    _palsu(monkeypatch, handler)
    jadwal_job.jalankan(engine, "sapu_batch", klinik_id, HARI)
    assert _status(engine, klinik_id).status == "berhasil"
    assert lihat == {"token": TOKEN, "path": "/api/internal/sapu-batch"}


def test_sapu_ditolak_web(engine, klinik_id, monkeypatch):
    _palsu(monkeypatch, lambda req: httpx.Response(401))
    jadwal_job.jalankan(engine, "sapu_batch", klinik_id, HARI)
    s = _status(engine, klinik_id)
    assert s.status == "gagal" and TOKEN not in s.galat


def test_sapu_web_mati(engine, klinik_id, monkeypatch):
    monkeypatch.setenv("SEDIA_WEB_URL", "http://127.0.0.1:1")
    jadwal_job.jalankan(engine, "sapu_batch", klinik_id, HARI)
    s = _status(engine, klinik_id)
    assert s.status == "gagal" and TOKEN not in s.galat
