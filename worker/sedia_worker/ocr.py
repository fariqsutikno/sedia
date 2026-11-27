"""OCR foto nota dan label obat dengan RapidOCR (ONNX, gratis, tanpa GPU, model ikut paketnya).

Keluarannya baris teks mentah. Menyusunnya jadi isian terstruktur dikerjakan web (model teks + validasi), bukan di sini.
"""
import io
from functools import lru_cache

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

MIN_SKOR = 0.5  # di bawah ini hasil dibuang: hampir pasti derau
TOLERANSI_BARIS = 0.5  # kotak satu baris bila pusat vertikalnya terpaut kurang dari separuh tinggi kotak
PEMISAH_KOLOM = " | "  # RapidOCR memecah kolom lebar jadi kotak terpisah; pemisah menjaga batas kolom bagi pembaca berikutnya


class FotoRusakError(Exception):
    pass


@lru_cache
def _mesin():
    from rapidocr_onnxruntime import RapidOCR  # impor lambat (muat model): hanya saat OCR pertama dipakai
    return RapidOCR()


def susun_baris(kotak: list) -> list[str]:
    """kotak: [(empat titik sudut, teks, skor)]. Mengurutkan atas-bawah, lalu kiri-kanan dalam satu baris."""
    isi = []
    for sudut, teks, skor in kotak:
        if float(skor) < MIN_SKOR or not teks.strip():
            continue
        ys = [p[1] for p in sudut]
        xs = [p[0] for p in sudut]
        isi.append({"y": (min(ys) + max(ys)) / 2, "tinggi": max(ys) - min(ys), "x": min(xs), "teks": teks.strip()})
    isi.sort(key=lambda k: k["y"])
    baris: list[list[dict]] = []
    for k in isi:
        if baris and abs(k["y"] - np.mean([b["y"] for b in baris[-1]])) < TOLERANSI_BARIS * k["tinggi"]:
            baris[-1].append(k)
        else:
            baris.append([k])
    return [PEMISAH_KOLOM.join(k["teks"] for k in sorted(b, key=lambda k: k["x"])) for b in baris]


def baca_foto(isi: bytes) -> list[str]:
    try:
        # Foto potret dari ponsel disimpan menyamping + tanda EXIF; tanpa diputar, baris nota terbaca menyamping dan kolomnya tercampur.
        gambar = np.array(ImageOps.exif_transpose(Image.open(io.BytesIO(isi))).convert("RGB"))
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as e:
        raise FotoRusakError from e
    hasil, _ = _mesin()(gambar)
    return susun_baris(hasil or [])
