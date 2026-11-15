"""Uji ulang rolling-origin, pita konformal, dan aturan pemilihan model (spec §14.5-14.6.1)."""
from dataclasses import dataclass, field

import numpy as np
import pandas as pd
from scipy.stats import poisson
from scipy.stats import t as dist_t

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
ALFA_PITA = KUANTIL_BAWAH + (1 - KUANTIL_ATAS)  # 0.2: pita 80%, untuk skor interval Winkler
# Model sederhana menang kecuali yang lebih rumit lebih tepat secara bermakna: DM satu sisi p < 0.10. Bukan 0.05 karena
# 13-21 origin memberi daya uji kecil; bukan selisih WAPE karena selisih 10% pada 13 origin masih sering hanya noise (Q50).
P_DM_MAKS = 0.10
MIN_SELISIH_DM = 2  # ragam butuh dua selisih
JENDELA_MA = (1, 4, 6, 8)  # jendela 1 = naif (minggu lalu terulang): anak tangga paling sederhana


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
    skor_interval: float = float("nan")  # skor Winkler rata-rata / rata-rata y: lebar + denda keluar pita, pita lebar tidak dihadiahi
    ramalan_dinilai: list[tuple[int, int, float, float, float, float]] = field(default_factory=list)  # (origin, h, y, ŷ, bawah, atas)


def _batas(residu: list[float], yhat: float) -> tuple[float, float]:
    if len(residu) < MIN_RESIDU:
        bawah, atas = yhat * (1 - LEBAR_KASAR), yhat * (1 + LEBAR_KASAR)
    else:
        koreksi = (len(residu) + 1) / len(residu)  # koreksi sampel kecil konformal split: kuantil n residu terlalu sempit
        q_bawah, q_atas = np.quantile(residu, [max(1 - (1 - KUANTIL_BAWAH) * koreksi, 0), min(KUANTIL_ATAS * koreksi, 1)])
        bawah, atas = yhat * (1 + q_bawah), yhat * (1 + q_atas)
    # Q64: hitungan kunjungan tak bisa lebih rapat dari Poisson; 10-20 residu per kelompok kecil meremehkan ekor itu
    return max(min(bawah, poisson.ppf(KUANTIL_BAWAH, yhat)), 0.0), max(atas, poisson.ppf(KUANTIL_ATAS, yhat))


def skor_winkler(y: float, bawah: float, atas: float) -> float:
    """Skor interval (Gneiting & Raftery 2007): lebar pita + 2/α × jarak keluar pita. Lebih kecil lebih baik."""
    return (atas - bawah) + 2 / ALFA_PITA * (max(bawah - y, 0) + max(y - atas, 0))


def _residu_relatif(y: float, yhat: float) -> float:
    # galat relatif, bukan mutlak: level kunjungan berayun 6-200/minggu (libur vs musim ISPA), galat ikut skala ramalan
    return (y - yhat) / max(yhat, 1.0)


def _pinball(y: float, pred: float, q: float) -> float:
    d = y - pred
    return max(q * d, (q - 1) * d)


def indeks_origin(seri: pd.DataFrame, akhir: int | None = None) -> np.ndarray:
    """N_ORIGIN minggu terisi terakhir sebelum `akhir` yang punya >= MIN_LATIH_UJI minggu terisi sebelum dirinya (minggu tutup tidak dihitung)."""
    terisi = np.flatnonzero(seri["jumlah"].notna().to_numpy()[:akhir])
    return terisi[MIN_LATIH_UJI:][-N_ORIGIN:]


def _jalankan(seri, kalender, kode, params, indeks_origin, pemanasan, akhir: int | None = None) -> HasilModel | None:
    """Minggu indeks >= akhir tak pernah jadi target: tetap tersimpan untuk uji tertahan, tidak ikut menilai."""
    y = seri["jumlah"].astype("float64").to_numpy()[:akhir]
    residu = {h: [] for h in range(1, HORIZON + 1)}
    sasaran = {h: [] for h in range(1, HORIZON + 1)}  # indeks minggu target tiap residu
    galat = total = 0.0
    kena = n = 0
    p10 = p90 = 0.0
    h1 = []  # (galat, y, kena) pada h=1 per origin
    galat_4minggu = total_4minggu = winkler = 0.0
    dinilai = []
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
            winkler += skor_winkler(y[j], bawah, atas)
            dinilai.append((i, h, float(y[j]), float(yhat[h - 1]), float(bawah), float(atas)))
            if h == 1:
                h1.append((e, y[j], ada))
    if not total:  # semua minggu yang dinilai nol: WAPE tak terdefinisi, model tidak bisa dibandingkan
        return None
    h1 = h1[-N_ORIGIN_KARTU:]
    sum_y1 = sum(b for _, b, _ in h1)
    return HasilModel(kode, params, galat / total, kena / n, p10 / n, p90 / n,
                      sum(a for a, _, _ in h1) / sum_y1 if sum_y1 else float("nan"),
                      int(sum(k for _, _, k in h1)), len(indeks_origin), residu,
                      galat_4minggu / total_4minggu if total_4minggu else float("nan"), winkler / total, dinilai)


def uji_ulang(seri: pd.DataFrame, kalender: pd.DataFrame, kode: str, akhir: int | None = None) -> HasilModel | None:
    """Uji ulang rolling-origin; jendela MA (kompleksitas) dipilih pada minggu yang sama. `akhir` menyisihkan minggu tertahan."""
    ada = indeks_origin(seri, akhir)
    if len(ada) < MIN_ORIGIN or not model.layak(kode, seri.iloc[:ada[0]]):
        return None
    awal = np.flatnonzero(seri["jumlah"].notna().to_numpy())
    pemanasan = [i for i in awal[awal < ada[0]][-N_PEMANASAN:] if i >= model.MIN_MINGGU[kode]]
    kandidat = [{"jendela": w} for w in JENDELA_MA] if kode == "ma" else [{}]
    teruji = [u for p in kandidat if (u := _jalankan(seri, kalender, kode, p, ada, pemanasan, akhir))]
    return _tangga_sederhana(teruji) if teruji else None


def galat_h1(hasil: HasilModel) -> dict[int, float]:
    return {i: abs(y - yhat) for i, h, y, yhat, _, _ in hasil.ramalan_dinilai if h == 1}


def selisih_h1(a: HasilModel, b: HasilModel) -> np.ndarray:
    """Galat h=1 a - b pada origin yang sama (h=1 saja: tanpa tumpang-tindih horizon, tanpa autokorelasi buatan)."""
    ga, gb = galat_h1(a), galat_h1(b)
    return np.array([ga[i] - gb[i] for i in sorted(ga.keys() & gb.keys())])


def uji_dm(selisih: np.ndarray, satu_sisi: bool = False) -> float:
    """Diebold-Mariano dengan koreksi sampel kecil Harvey-Leybourne-Newbold, horizon 1, sebaran t n-1.
    selisih = galat model - galat pembanding. Satu sisi: H1 model lebih tepat (rata-rata selisih < 0)."""
    n = len(selisih)
    ragam = np.mean((selisih - selisih.mean()) ** 2) if n else 0.0
    if n < MIN_SELISIH_DM or ragam == 0:
        return float("nan")
    statistik = selisih.mean() / np.sqrt(ragam / n) * np.sqrt((n - 1) / n)
    return float(dist_t.cdf(statistik, n - 1)) if satu_sisi else float(2 * dist_t.sf(abs(statistik), n - 1))


def lebih_tepat_bermakna(rumit: HasilModel, sederhana: HasilModel) -> bool:
    p = uji_dm(selisih_h1(rumit, sederhana), satu_sisi=True)
    return p == p and p < P_DM_MAKS


def _tangga_sederhana(urut_sederhana: list[HasilModel]) -> HasilModel:
    """Naik satu anak tangga kerumitan hanya bila anak tangga itu mengalahkan pilihan sejauh ini secara bermakna."""
    terpilih = urut_sederhana[0]
    for calon in urut_sederhana[1:]:
        if lebih_tepat_bermakna(calon, terpilih):
            terpilih = calon
    return terpilih


def pilih(hasil: list[HasilModel]) -> str:
    """Model paling sederhana yang memadai (urutan model.MODEL; naif ada di dalam ma jendela 1). Hanya galat titik:
    cakupan milik pita, dan saringan cakupan 70-90% membuat pilihan melompat bila satu minggu pindah sisi batas (Q45, Q64)."""
    if not hasil:
        raise ValueError("tidak ada model yang layak")
    urut = {k: i for i, k in enumerate(model.MODEL)}
    return _tangga_sederhana(sorted(hasil, key=lambda r: urut[r.model])).model


def interval(hasil: HasilModel, yhat: np.ndarray) -> tuple[np.ndarray, np.ndarray, bool]:
    gabungan = [r for h in hasil.residu for r in hasil.residu[h]]  # semua horizon, sama seperti saat uji ulang
    batas = [_batas(gabungan, float(y)) for y in yhat]
    kasar = len(gabungan) < MIN_RESIDU
    return np.array([b for b, _ in batas]), np.array([a for _, a in batas]), kasar
