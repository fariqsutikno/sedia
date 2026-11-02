import pytest
from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient

from sedia_worker.app import app, galat_http, wajib_token
from sedia_worker.config import muat
from sedia_worker.db import mesin, tabel


@pytest.fixture
def klien_terlindung(monkeypatch):
    monkeypatch.setenv("SEDIA_WORKER_TOKEN", "benar")
    monkeypatch.setenv("DATABASE_URL", "postgres://x/x")
    uji = FastAPI()
    uji.add_exception_handler(HTTPException, galat_http)
    uji.get("/uji", dependencies=[Depends(wajib_token)])(lambda: {})
    return TestClient(uji)


def test_refleksi_tabel(engine):
    kolom = tabel(engine, "perkiraan").c
    assert "angka" in kolom and "batas_bawah" in kolom


def test_mesin_menulis_ulang_driver():
    assert mesin("postgres://u:p@h/d").url.drivername == "postgresql+psycopg"


def test_sehat():
    r = TestClient(app).get("/sehat")
    assert r.status_code == 200 and r.json() == {"status": "ok"}


def test_token_salah_dan_hilang_401(klien_terlindung):
    for headers in ({"X-Sedia-Token": "salah"}, {}):
        r = klien_terlindung.get("/uji", headers=headers)
        assert r.status_code == 401 and r.json() == {"kode": "TIDAK_BERWENANG"}
    assert klien_terlindung.get("/uji", headers={"X-Sedia-Token": "benar"}).status_code == 200


def test_token_kosong_ditolak(monkeypatch):
    monkeypatch.setenv("SEDIA_WORKER_TOKEN", "")
    monkeypatch.setenv("DATABASE_URL", "postgres://x/x")
    with pytest.raises(RuntimeError, match="SEDIA_WORKER_TOKEN"):
        muat()
