from fastapi import Depends
from fastapi.testclient import TestClient

from sedia_worker.app import app, wajib_token
from sedia_worker.db import tabel


def test_refleksi_tabel(engine):
    kolom = tabel(engine, "perkiraan").c
    assert "angka" in kolom and "batas_bawah" in kolom


def test_sehat():
    r = TestClient(app).get("/sehat")
    assert r.status_code == 200 and r.json() == {"status": "ok"}


@app.get("/uji-token", dependencies=[Depends(wajib_token)])
def _uji_token():
    return {}


def test_token_salah_401(monkeypatch):
    monkeypatch.setenv("SEDIA_WORKER_TOKEN", "benar")
    monkeypatch.setenv("DATABASE_URL", "postgres://x/x")
    r = TestClient(app).get("/uji-token", headers={"X-Sedia-Token": "salah"})
    assert r.status_code == 401 and r.json() == {"kode": "TIDAK_BERWENANG"}
    assert TestClient(app).get("/uji-token", headers={"X-Sedia-Token": "benar"}).status_code == 200
