"""Evaluasi data nyata dengan minggu tertahan: pilih model di minggu pengembangan, nilai sekali di minggu terakhir.

Tanpa kebocoran: tiap ramalan dari data sebelum origin-nya, tiap pita dari residu yang minggu targetnya sudah lewat,
dan pemilihan model + jendela MA hanya melihat minggu < akhir pengembangan.
"""
from dataclasses import dataclass

import numpy as np
import pandas as pd
from scipy.stats import t as dist_t

from sedia_worker import model
from sedia_worker.backtest import HasilModel, _jalankan, indeks_origin, pilih, uji_ulang

MINGGU_TERTAHAN = 8  # 47 minggu nyata: 8 tertahan menyisakan 13 origin pengembangan (>= MIN_ORIGIN 12) setelah 26 minggu latih
MIN_SELISIH_DM = 2  # ragam butuh dua selisih
BASELINE = ("naif", "snaive", "ma")


@dataclass
class EvaluasiKelompok:
    terpilih: str
    pengembangan: HasilModel  # model terpilih, rolling-origin di minggu pengembangan
    tertahan: HasilModel  # model terpilih, minggu tertahan
    baseline: str  # baseline terbaik di minggu pengembangan
    baseline_tertahan: HasilModel
    naif_tertahan: HasilModel
    wape_latih: float  # satu langkah, parameter dipasang pada seluruh minggu pengembangan
    p_dm: float  # SEDIA lawan baseline terbaik, galat h=1 di minggu tertahan


def akhir_pengembangan(seri: pd.DataFrame) -> int:
    return len(seri) - MINGGU_TERTAHAN


def wape(ramalan_dinilai, h: int | None = None) -> float:
    pasangan = [(y, yhat) for _, hh, y, yhat, _, _ in ramalan_dinilai if h is None or hh == h]
    total = sum(y for y, _ in pasangan)
    return sum(abs(y - yhat) for y, yhat in pasangan) / total if total else float("nan")


def galat_h1(hasil: HasilModel) -> dict[int, float]:
    return {i: abs(y - yhat) for i, h, y, yhat, _, _ in hasil.ramalan_dinilai if h == 1}


def uji_dm(selisih: np.ndarray) -> float:
    """Diebold-Mariano dengan koreksi sampel kecil Harvey-Leybourne-Newbold, horizon 1 (tanpa autokovarians), dua sisi.
    selisih = galat SEDIA - galat baseline; p kecil + rata-rata negatif = SEDIA lebih tepat."""
    n = len(selisih)
    ragam = np.mean((selisih - selisih.mean()) ** 2)
    if n < MIN_SELISIH_DM or ragam == 0:
        return float("nan")
    statistik = selisih.mean() / np.sqrt(ragam / n) * np.sqrt((n - 1) / n)
    return float(2 * dist_t.sf(abs(statistik), n - 1))


def selisih_h1(a: HasilModel, b: HasilModel) -> np.ndarray:
    ga, gb = galat_h1(a), galat_h1(b)
    return np.array([ga[i] - gb[i] for i in sorted(ga.keys() & gb.keys())])


def _wape_latih(kode: str, params: dict, latih: pd.DataFrame, kalender: pd.DataFrame, origin: np.ndarray) -> float:
    cocok = model.cocok_dalam_sampel(kode, latih, kalender, params)
    y = latih["jumlah"].astype("float64").to_numpy()
    baris = [i for i in origin if i < len(y) and not np.isnan(y[i]) and not np.isnan(cocok[i])]
    return float(np.abs(y[baris] - cocok[baris]).sum() / y[baris].sum()) if baris else float("nan")


def _tertahan(seri, kalender, hasil: HasilModel, akhir: int) -> HasilModel:
    """Origin di minggu tertahan; semua origin pengembangan jadi pemanasan supaya pita memakai residu yang sudah lewat."""
    terisi = np.flatnonzero(seri["jumlah"].notna().to_numpy())
    pemanasan = [i for i in terisi if model.MIN_MINGGU[hasil.model] <= i < akhir]
    return _jalankan(seri, kalender, hasil.model, hasil.params, terisi[terisi >= akhir], pemanasan)


def evaluasi_kelompok(seri: pd.DataFrame, kalender: pd.DataFrame) -> EvaluasiKelompok | None:
    akhir = akhir_pengembangan(seri)
    origin = indeks_origin(seri, akhir)
    pengembangan = {h.model: h for k in model.MODEL if (h := uji_ulang(seri, kalender, k, akhir))}
    if not pengembangan:
        return None
    terpilih = pengembangan[pilih(list(pengembangan.values()))]
    calon_baseline = {k: v for k, v in pengembangan.items() if k in BASELINE}
    calon_baseline["naif"] = _jalankan(seri, kalender, "ma", {"jendela": 1}, origin, [], akhir)
    kode_baseline, baseline = min(calon_baseline.items(), key=lambda kv: kv[1].wape)
    naif_tertahan = _jalankan(seri, kalender, "ma", {"jendela": 1}, np.arange(akhir, len(seri)), [], None)
    baseline_tertahan = naif_tertahan if kode_baseline == "naif" else _tertahan(seri, kalender, baseline, akhir)
    tertahan = _tertahan(seri, kalender, terpilih, akhir)
    return EvaluasiKelompok(terpilih.model, terpilih, tertahan, kode_baseline, baseline_tertahan, naif_tertahan,
                            _wape_latih(terpilih.model, terpilih.params, seri.iloc[:akhir], kalender, origin),
                            uji_dm(selisih_h1(tertahan, baseline_tertahan)))


def cakupan(ramalan_dinilai) -> float:
    return float(np.mean([bawah <= y <= atas for _, _, y, _, bawah, atas in ramalan_dinilai])) if ramalan_dinilai else float("nan")
