"""Uji ulang rolling-origin, pita konformal, dan aturan pemilihan model (spec §14.5-14.6.1)."""
from dataclasses import dataclass, field

import numpy as np
import pandas as pd

from sedia_worker import model

N_ORIGIN = 26
MIN_ORIGIN = 12
MIN_LATIH_UJI = 26  # origin perlu setidaknya setengah tahun data latih; sama untuk semua model supaya WAPE-nya sebanding
N_ORIGIN_KARTU = 12  # mirrors web baca.ts MINGGU_KARTU_AKURASI
N_PEMANASAN = 12  # origin tak dinilai; residunya hanya mengisi kuantil konformal
HORIZON = 4
KUANTIL_BAWAH, KUANTIL_ATAS = 0.1, 0.9
MIN_RESIDU = 12
LEBAR_KASAR = 0.5  # [ASUMSI] Q43/Q64: ±15% menutup ~30% minggu nyata (WAPE glm 0.3-0.6); ±50% sebanding galat itu
CAKUPAN_MIN, CAKUPAN_MAKS = 0.70, 0.90
GAIN_MIN_ATAS_BASELINE = 0.10
TOLERANSI_SERI = 0.02
JENDELA_MA = (4, 6, 8)


@dataclass
class HasilModel:
    model: str
    params: dict
    wape: float
    cakupan: float
    pinball_10: float = 0
    pinball_90: float = 0
    wape_h1_12: float = 0
    cakupan_h1_12: int = 0
    n_origin: int = 0
    residu: dict[int, list[float]] = field(default_factory=dict)
    wape_4minggu: float = float("nan")  # galat jumlah 4 minggu ke depan: ukuran yang menentukan pesanan bulanan


def _batas(residu: list[float], yhat: float) -> tuple[float, float]:
    if len(residu) < MIN_RESIDU:
        return yhat * (1 - LEBAR_KASAR), yhat * (1 + LEBAR_KASAR)
    koreksi = (len(residu) + 1) / len(residu)  # koreksi sampel kecil konformal split: kuantil n residu terlalu sempit
    bawah, atas = np.quantile(residu, [max(1 - (1 - KUANTIL_BAWAH) * koreksi, 0), min(KUANTIL_ATAS * koreksi, 1)])
    return max(yhat * (1 + bawah), 0.0), max(yhat * (1 + atas), 0.0)


def _residu_relatif(y: float, yhat: float) -> float:
    # galat relatif, bukan mutlak: level kunjungan berayun 6-200/minggu (libur vs musim ISPA), galat ikut skala ramalan
    return (y - yhat) / max(yhat, 1.0)


def _pinball(y: float, pred: float, q: float) -> float:
    d = y - pred
    return max(q * d, (q - 1) * d)


def indeks_origin(seri: pd.DataFrame) -> np.ndarray:
    """N_ORIGIN minggu terisi terakhir yang punya >= MIN_LATIH_UJI minggu terisi sebelum dirinya (minggu tutup tidak dihitung)."""
    terisi = np.flatnonzero(seri["jumlah"].notna().to_numpy())
    return terisi[MIN_LATIH_UJI:][-N_ORIGIN:]


def _jalankan(seri, kalender, kode, params, indeks_origin, pemanasan) -> HasilModel | None:
    y = seri["jumlah"].astype("float64").to_numpy()
    residu = {h: [] for h in range(1, HORIZON + 1)}
    sasaran = {h: [] for h in range(1, HORIZON + 1)}  # indeks minggu target tiap residu
    galat = total = 0.0
    kena = n = 0
    p10 = p90 = 0.0
    h1 = []  # (galat, y, kena) pada h=1 per origin
    galat_4minggu = total_4minggu = 0.0
    for i in [*pemanasan, *indeks_origin]:
        skor = i >= indeks_origin[0]
        yhat = model.ramal(kode, seri.iloc[:i], kalender, h=HORIZON, params=params)
        # target sudah lewat saat origin i; semua horizon digabung supaya riwayat pendek cepat lepas dari pita kasar
        sebelum = [r for h in residu for r, s in zip(residu[h], sasaran[h]) if s < i]
        nyata = y[i:i + HORIZON]
        if skor and len(nyata) == HORIZON and not np.isnan(nyata).any():
            galat_4minggu += abs(nyata.sum() - yhat.sum())
            total_4minggu += nyata.sum()
        for h in range(1, HORIZON + 1):
            j = i + h - 1
            if j >= len(y) or np.isnan(y[j]):
                continue
            residu[h].append(_residu_relatif(float(y[j]), float(yhat[h - 1])))
            sasaran[h].append(j)
            if not skor:
                continue
            bawah, atas = _batas(sebelum, yhat[h - 1])
            e = abs(y[j] - yhat[h - 1])
            galat, total = galat + e, total + y[j]
            ada = bawah <= y[j] <= atas
            kena, n = kena + ada, n + 1
            p10 += _pinball(y[j], bawah, KUANTIL_BAWAH)
            p90 += _pinball(y[j], atas, KUANTIL_ATAS)
            if h == 1:
                h1.append((e, y[j], ada))
    if not total:  # semua minggu yang dinilai nol: WAPE tak terdefinisi, model tidak bisa dibandingkan
        return None
    h1 = h1[-N_ORIGIN_KARTU:]
    sum_y1 = sum(b for _, b, _ in h1)
    return HasilModel(kode, params, galat / total, kena / n, p10 / n, p90 / n,
                      sum(a for a, _, _ in h1) / sum_y1 if sum_y1 else float("nan"),
                      int(sum(k for _, _, k in h1)), len(indeks_origin), residu,
                      galat_4minggu / total_4minggu if total_4minggu else float("nan"))


def uji_ulang(seri: pd.DataFrame, kalender: pd.DataFrame, kode: str) -> HasilModel | None:
    ada = indeks_origin(seri)
    if len(ada) < MIN_ORIGIN or not model.layak(kode, seri.iloc[:ada[0]]):
        return None
    awal = np.flatnonzero(seri["jumlah"].notna().to_numpy())
    pemanasan = [i for i in awal[awal < ada[0]][-N_PEMANASAN:] if i >= model.MIN_MINGGU[kode]]
    kandidat = [{"jendela": w} for w in JENDELA_MA] if kode == "ma" else [{}]
    teruji = [u for p in kandidat if (u := _jalankan(seri, kalender, kode, p, ada, pemanasan))]
    return min(teruji, key=lambda r: r.wape, default=None)


def pilih(hasil: list[HasilModel]) -> str:
    if not hasil:
        raise ValueError("tidak ada model yang layak")
    urut = {k: i for i, k in enumerate(model.MODEL)}
    aktif = [r for r in hasil if CAKUPAN_MIN <= r.cakupan <= CAKUPAN_MAKS] or hasil  # [ASUMSI] Q45
    terbaik = min(r.wape for r in aktif)
    menang = min((r for r in aktif if r.wape <= terbaik * (1 + TOLERANSI_SERI)), key=lambda r: urut[r.model])
    wape = {r.model: r.wape for r in hasil}
    baseline = min((w for k, w in wape.items() if k in ("snaive", "ma")), default=None)  # [ASUMSI] Q49
    if menang.model in ("snaive", "ma") or baseline is None:
        return menang.model
    if menang.wape > baseline * (1 - GAIN_MIN_ATAS_BASELINE):
        return "ma" if "ma" in wape else menang.model
    return menang.model


def interval(hasil: HasilModel, yhat: np.ndarray) -> tuple[np.ndarray, np.ndarray, bool]:
    gabungan = [r for h in hasil.residu for r in hasil.residu[h]]  # semua horizon, sama seperti saat uji ulang
    batas = [_batas(gabungan, float(y)) for y in yhat]
    kasar = len(gabungan) < MIN_RESIDU
    return np.array([b for b, _ in batas]), np.array([a for _, a in batas]), kasar
