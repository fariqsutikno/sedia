"""Evaluasi data nyata dengan minggu tertahan: pilih model di minggu pengembangan, nilai sekali di minggu terakhir.

Tanpa kebocoran: tiap ramalan dari data sebelum origin-nya, tiap pita dari residu yang minggu targetnya sudah lewat,
dan pemilihan model + jendela MA hanya melihat minggu < akhir pengembangan.
"""
from dataclasses import dataclass

import numpy as np
import pandas as pd

from sedia_worker import model
from sedia_worker.backtest import P_DM_MAKS, HasilModel, _jalankan, indeks_origin, pilih, selisih_h1, uji_dm, uji_ulang

MINGGU_TERTAHAN = 8  # 47 minggu nyata: 8 tertahan menyisakan 13 origin pengembangan (>= MIN_ORIGIN 12) setelah 26 minggu latih


@dataclass
class EvaluasiKelompok:
    terpilih: str  # label: naif, ma(w), glm, ...
    alasan: str
    pengembangan: HasilModel  # model terpilih, rolling-origin di minggu pengembangan
    tertahan: HasilModel  # model terpilih, minggu tertahan
    naif_tertahan: HasilModel
    wape_latih: float  # satu langkah, parameter dipasang pada seluruh minggu pengembangan
    p_dm: float  # SEDIA lawan naif, galat h=1 di minggu tertahan, dua sisi


def label(hasil: HasilModel) -> str:
    if hasil.model != "ma":
        return hasil.model
    return "naif" if hasil.params["jendela"] == 1 else f"ma({hasil.params['jendela']})"


def akhir_pengembangan(seri: pd.DataFrame) -> int:
    return len(seri) - MINGGU_TERTAHAN


def wape(ramalan_dinilai, h: int | None = None) -> float:
    pasangan = [(y, yhat) for _, hh, y, yhat, _, _ in ramalan_dinilai if h is None or hh == h]
    total = sum(y for y, _ in pasangan)
    return sum(abs(y - yhat) for y, yhat in pasangan) / total if total else float("nan")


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


def _alasan(terpilih: HasilModel, pengembangan: dict[str, HasilModel], naif: HasilModel) -> str:
    def p_lawan_naif(h):
        return uji_dm(selisih_h1(h, naif), satu_sisi=True)
    if terpilih.model != "ma" or terpilih.params["jendela"] != 1:
        return f"mengalahkan anak tangga di bawahnya, DM p<{P_DM_MAKS:.2f} (lawan naif p={p_lawan_naif(terpilih):.2f})"
    rumit = [h for h in pengembangan.values() if h is not terpilih]
    if not rumit:
        return "satu-satunya model layak"
    terbaik = min(rumit, key=lambda h: h.wape)
    return f"tak ada yang lebih rumit bermakna lebih tepat (terbaik {label(terbaik)}: DM p={p_lawan_naif(terbaik):.2f})"


def evaluasi_kelompok(seri: pd.DataFrame, kalender: pd.DataFrame) -> EvaluasiKelompok | None:
    akhir = akhir_pengembangan(seri)
    origin = indeks_origin(seri, akhir)
    pengembangan = {h.model: h for k in model.MODEL if (h := uji_ulang(seri, kalender, k, akhir))}
    if not pengembangan:
        return None
    terpilih = pengembangan[pilih(list(pengembangan.values()))]
    naif = _jalankan(seri, kalender, "ma", {"jendela": 1}, origin, [], akhir)
    terisi = np.flatnonzero(seri["jumlah"].notna().to_numpy())
    naif_tertahan = _jalankan(seri, kalender, "ma", {"jendela": 1}, terisi[terisi >= akhir], [], None)
    tertahan = _tertahan(seri, kalender, terpilih, akhir)
    return EvaluasiKelompok(label(terpilih), _alasan(terpilih, pengembangan, naif), terpilih, tertahan, naif_tertahan,
                            _wape_latih(terpilih.model, terpilih.params, seri.iloc[:akhir], kalender, origin),
                            uji_dm(selisih_h1(tertahan, naif_tertahan)))


def cakupan(ramalan_dinilai) -> float:
    return float(np.mean([bawah <= y <= atas for _, _, y, _, bawah, atas in ramalan_dinilai])) if ramalan_dinilai else float("nan")
