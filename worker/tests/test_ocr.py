import io

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw, ImageFont

from sedia_worker import ocr
from sedia_worker.app import app


def kotak(x, y, teks, skor=0.9, tinggi=20):
    return ([[x, y], [x + 100, y], [x + 100, y + tinggi], [x, y + tinggi]], teks, skor)


def test_susun_baris_urut_atas_bawah_kiri_kanan_dan_buang_derau():
    hasil = [kotak(300, 102, "30.000"), kotak(0, 100, "Amoxicillin"), kotak(0, 20, "APOTEK"), kotak(150, 98, "20 tab"), kotak(0, 60, "x", skor=0.2)]
    assert ocr.susun_baris(hasil) == ["APOTEK", "Amoxicillin | 20 tab | 30.000"]


def foto_nota() -> bytes:
    gambar = Image.new("RGB", (700, 200), "white")
    d = ImageDraw.Draw(gambar)
    for i, t in enumerate(["APOTEK SEHAT", "Paracetamol 500mg 100 tab 40.000"]):
        d.text((20, 20 + i * 70), t, fill="black", font=ImageFont.load_default(size=32))
    buf = io.BytesIO()
    gambar.save(buf, "PNG")
    return buf.getvalue()


def test_baca_foto_sungguhan_membaca_nama_obat():
    teks = " ".join(ocr.baca_foto(foto_nota())).replace(" ", "").lower()
    assert "paracetamol" in teks and "40.000" in teks


@pytest.fixture
def klien(monkeypatch):
    monkeypatch.setenv("SEDIA_WORKER_TOKEN", "benar")
    monkeypatch.setenv("DATABASE_URL", "postgres://x/x")
    return TestClient(app)


def test_endpoint_butuh_token(klien):
    assert klien.post("/ocr", content=foto_nota()).status_code == 401


def test_endpoint_membaca_dan_menolak_foto_rusak(klien):
    ok = klien.post("/ocr", content=foto_nota(), headers={"X-Sedia-Token": "benar"})
    assert ok.status_code == 200 and any("APOTEK" in b.upper() for b in ok.json()["baris"])
    rusak = klien.post("/ocr", content=b"bukan gambar", headers={"X-Sedia-Token": "benar"})
    assert rusak.status_code == 422 and rusak.json()["kode"] == "FOTO_RUSAK"


def test_baca_foto_memutar_sesuai_exif():
    tegak = Image.open(io.BytesIO(foto_nota())).convert("RGB")
    tersimpan = tegak.rotate(90, expand=True)  # sensor menyimpan menyamping, EXIF 6 minta diputar 90 derajat searah jarum jam
    exif = Image.Exif()
    exif[0x0112] = 6
    buf = io.BytesIO()
    tersimpan.save(buf, "JPEG", quality=92, exif=exif)
    teks = " ".join(ocr.baca_foto(buf.getvalue())).replace(" ", "").lower()
    assert "paracetamol" in teks and "40.000" in teks
