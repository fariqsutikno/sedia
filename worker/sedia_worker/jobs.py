"""Isi job malam AI-1/AI-2 (spec §14.1, §14.10). Satu transaksi per (klinik, job); job_run dicatat di jadwal_job.py."""
import hashlib
from datetime import date, timedelta
from uuid import UUID

import httpx
import pandas as pd
from sqlalchemy import func
from sqlalchemy.engine import Connection, Engine

from sedia_worker import agregasi, backtest, config, faktor, model, simpan, tampilan
from sedia_worker.backtest import HasilModel
from sedia_worker.faktor import TAHAP_PERKIRAAN, TAHAP_RATA_RATA, TAHAP_STOK_MINIMUM
from sedia_worker.simpan import Kelompok, upsert

HORIZON = backtest.HORIZON
HARI_USANG = 7
SAPU_TIMEOUT_S = 60
VERSI_TANPA_UJI = 0  # perkiraan rata-rata sederhana (data < 12 bulan) tanpa baris model_registry
PESAN_TIDAK_TERSEDIA = "Perkiraan SEDIA sedang tidak tersedia; usulan memakai rata-rata pemakaian"
PESAN_DATA_BARU = f"Data klinik masih kurang dari {faktor.BULAN_PERKIRAAN} bulan; perkiraan memakai rata-rata pemakaian terakhir"
PESAN_BELUM_UJI = "Kelompok ini belum punya hasil uji ulang; perkiraan memakai rata-rata pemakaian terakhir"
PESAN_STOK_MINIMUM = f"Data klinik masih kurang dari {faktor.BULAN_RATA_RATA} bulan; usulan memakai stok minimum"


def _seri_semua(c: Connection, klinik_id: UUID, kelompok: list[Kelompok], kalender: pd.DataFrame) -> dict[UUID, pd.DataFrame]:
    """Seri mingguan tiap kelompok dihitung dari riwayat_kunjungan memakai awalan ICD-10 dari tabel kelompok."""
    kunjungan = simpan.riwayat_kunjungan(c, klinik_id)
    if kunjungan.empty or not kelompok:
        return {}
    mingguan = agregasi.mingguan(kunjungan, kalender, {str(k.id): k.prefiks for k in kelompok})
    # Kelompok tanpa satu pun kunjungan tidak punya apa-apa untuk diuji: dilewati (tahap stok minimum), bukan menggagalkan job.
    return {UUID(str(kid)): seri.reset_index(drop=True) for kid, seri in mingguan.groupby("kelompok", sort=False) if seri["jumlah"].fillna(0).sum() > 0}


def _baris_agregasi(klinik_id: UUID, kelompok_id: UUID, seri: pd.DataFrame) -> list[dict]:
    return [dict(klinik_id=klinik_id, kelompok_id=kelompok_id, minggu=r.minggu.date(), jumlah=None if pd.isna(r.jumlah) else int(r.jumlah),
                 hari_buka=int(r.hari_buka), outlier=bool(r.outlier)) for r in seri.itertuples()]


def job_agregasi(engine: Engine, klinik_id: UUID, run_date: date) -> int:
    with engine.begin() as c:
        kalender = simpan.kalender_kejadian(c, klinik_id)
        seri_per_kelompok = _seri_semua(c, klinik_id, simpan.kelompok_aktif(c, klinik_id), kalender)
        baris = [b for kid, seri in seri_per_kelompok.items() for b in _baris_agregasi(klinik_id, kid, seri)]
        n_baris = upsert(c, "agg_kunjungan_mingguan", baris, ["klinik_id", "kelompok_id", "minggu"])
        mutasi = simpan.mutasi_stok(c, klinik_id)
        if not mutasi.empty:
            pakai = agregasi.pemakaian_harian(mutasi, simpan.tak_terlayani(c, klinik_id))
            baris = [dict(klinik_id=klinik_id, **{**r, "tanggal": r["tanggal"].date()}) for r in pakai.to_dict("records")]
            n_baris += upsert(c, "agg_pemakaian_harian", baris, ["klinik_id", "obat_id", "tanggal"])
    return n_baris


def _hash_seri(seri: pd.DataFrame) -> str:
    return hashlib.sha256(pd.util.hash_pandas_object(seri[["minggu", "jumlah"]], index=False).to_numpy().tobytes()).hexdigest()


def _baris_backtest(klinik_id: UUID, kelompok_id: UUID, run_date: date, periode: str, uji_per_model: list[HasilModel], terpilih: str) -> list[dict]:
    return [dict(klinik_id=klinik_id, kelompok_id=kelompok_id, model=u.model, wape=u.wape, cakupan_rentang=u.cakupan,
                 pinball_10=u.pinball_10, pinball_90=u.pinball_90, wape_h1_12=u.wape_h1_12, cakupan_h1_12=u.cakupan_h1_12,
                 n_origin=u.n_origin, periode=periode, dipilih=u.model == terpilih, run_date=run_date) for u in uji_per_model]


def job_uji_ulang(engine: Engine, klinik_id: UUID, run_date: date) -> int:
    n_baris = 0
    with engine.begin() as c:
        kalender = simpan.kalender_kejadian(c, klinik_id)
        kelompok = simpan.kelompok_aktif(c, klinik_id)
        seri_per_kelompok = _seri_semua(c, klinik_id, kelompok, kalender)
        for k in kelompok:
            seri = seri_per_kelompok.get(k.id)
            if seri is None:
                continue
            uji_per_model = [u for kode in model.MODEL if (u := backtest.uji_ulang(seri, kalender, kode))]
            if not uji_per_model:
                continue
            terpilih = backtest.pilih(uji_per_model)
            dari, sampai = seri["minggu"].min().date(), seri["minggu"].max().date()
            simpan.hapus_backtest_hari_ini(c, klinik_id, k.id, run_date)
            n_baris += upsert(c, "backtest", _baris_backtest(klinik_id, k.id, run_date, f"{dari} s/d {sampai}", uji_per_model, terpilih),
                              ["klinik_id", "kelompok_id", "model", "run_date"])
            menang = next(u for u in uji_per_model if u.model == terpilih)
            dasar = next((u for u in uji_per_model if u.model == "ma"), None)
            mode = tampilan.mode_perkiraan(terpilih, len(seri), menang.wape, dasar.wape if dasar else None)
            simpan.ganti_model_terpilih(c, klinik_id, k.id, dict(
                model_kode=terpilih, params=menang.params, data_from=dari, data_to=sampai, data_hash=_hash_seri(seri),
                metrics=dict(wape=menang.wape, cakupan=menang.cakupan, mode=mode, residu={str(h): v for h, v in menang.residu.items()})))
            n_baris += 1
    return n_baris


def _dari_registry(registry: dict) -> HasilModel:
    metrics = registry["metrics"]
    return HasilModel(registry["model_kode"], registry["params"], metrics["wape"], metrics["cakupan"],
                      residu={int(h): v for h, v in metrics["residu"].items()})


def _tanpa_residu(kode: str) -> HasilModel:
    return HasilModel(kode, {}, wape=0, cakupan=0, residu={h: [] for h in range(1, HORIZON + 1)})


def _baris_faktor(klinik_id: UUID, kelompok_id: UUID, nilai_faktor: float, alasan: str, nama_tahap: str) -> dict:
    return dict(klinik_id=klinik_id, kelompok_id=kelompok_id, faktor=nilai_faktor, alasan=alasan, tahap=nama_tahap, dihitung_pada=func.now())


def _bulan_data_klinik(seri_per_kelompok: dict[UUID, pd.DataFrame]) -> float:
    return faktor.bulan_data(next(iter(seri_per_kelompok.values()))) if seri_per_kelompok else 0.0


def _perkiraan(c: Connection, klinik_id: UUID, kelompok: list[Kelompok], seri_per_kelompok: dict, kalender: pd.DataFrame, registry: dict) -> int:
    n_baris = 0
    tahap_klinik = faktor.tahap(_bulan_data_klinik(seri_per_kelompok))
    baris_faktor = []
    for k in kelompok:
        if tahap_klinik == TAHAP_STOK_MINIMUM or k.id not in seri_per_kelompok:
            baris_faktor.append(_baris_faktor(klinik_id, k.id, 1, PESAN_STOK_MINIMUM, TAHAP_STOK_MINIMUM))
            continue
        seri = seri_per_kelompok[k.id]
        terdaftar = registry.get(k.id) if tahap_klinik == TAHAP_PERKIRAAN else None
        tahap_kelompok = tahap_klinik if terdaftar or tahap_klinik != TAHAP_PERKIRAAN else TAHAP_RATA_RATA
        model_terpilih = _dari_registry(terdaftar) if terdaftar else _tanpa_residu("ma")
        ramalan = model.ramal(model_terpilih.model, seri, kalender, HORIZON, model_terpilih.params)
        bawah, atas, kasar = backtest.interval(model_terpilih, ramalan)
        senin = seri["minggu"].iloc[-1]
        minggu_depan = [(senin + timedelta(weeks=h)).date() for h in range(1, HORIZON + 1)]
        n_baris += upsert(c, "perkiraan", [dict(
            klinik_id=klinik_id, kelompok_id=k.id, minggu=minggu_depan[h - 1], h=h,
            angka=float(ramalan[h - 1]), batas_bawah=float(bawah[h - 1]), batas_atas=float(atas[h - 1]),
            model=model_terpilih.model, model_versi=terdaftar["versi"] if terdaftar else VERSI_TANPA_UJI, kasar=bool(kasar))
            for h in range(1, HORIZON + 1)], ["klinik_id", "kelompok_id", "minggu"])
        simpan.hapus_perkiraan_usang(c, klinik_id, k.id, minggu_depan)
        if terdaftar:
            kontribusi = model.kontribusi_kejadian(model_terpilih.model, seri, kalender, HORIZON)
            nilai_faktor, alasan = faktor.hitung_faktor(k.nama, model_terpilih.model, seri, ramalan, kontribusi)
            baris_faktor.append(_baris_faktor(klinik_id, k.id, nilai_faktor, alasan, tahap_klinik))
        else:
            alasan = PESAN_DATA_BARU if tahap_klinik != TAHAP_PERKIRAAN else PESAN_BELUM_UJI
            baris_faktor.append(_baris_faktor(klinik_id, k.id, 1, alasan, tahap_kelompok))
    upsert(c, "faktor_kelompok", baris_faktor, ["klinik_id", "kelompok_id"])
    return n_baris


def job_perkiraan(engine: Engine, klinik_id: UUID, run_date: date) -> int:
    try:
        with engine.connect() as c:
            kelompok, kalender = simpan.kelompok_aktif(c, klinik_id), simpan.kalender_kejadian(c, klinik_id)
            seri = _seri_semua(c, klinik_id, kelompok, kalender)
            punya_registry = bool(simpan.model_terpilih(c, klinik_id))
        if not punya_registry and faktor.tahap(_bulan_data_klinik(seri)) == TAHAP_PERKIRAAN:
            job_uji_ulang(engine, klinik_id, run_date)
        with engine.begin() as c:
            return _perkiraan(c, klinik_id, kelompok, seri, kalender, simpan.model_terpilih(c, klinik_id))
    except Exception:
        _turun_ke_rata_rata(engine, klinik_id, run_date)
        raise


def _turun_ke_rata_rata(engine: Engine, klinik_id: UUID, run_date: date) -> None:
    """§14.10: perkiraan lama dipertahankan; baru bila sudah > 7 hari, tahap turun + admin diberi tahu."""
    with engine.begin() as c:
        terakhir = simpan.perkiraan_berhasil_terakhir(c, klinik_id)
        if terakhir and run_date - terakhir <= timedelta(days=HARI_USANG):
            return
        upsert(c, "faktor_kelompok", [_baris_faktor(klinik_id, k.id, 1, PESAN_TIDAK_TERSEDIA, TAHAP_RATA_RATA)
                                      for k in simpan.kelompok_aktif(c, klinik_id)], ["klinik_id", "kelompok_id"])
        simpan.beri_tahu_perkiraan_tidak_tersedia(c, klinik_id, PESAN_TIDAK_TERSEDIA + ".")


def job_sapu_batch(engine: Engine, klinik_id: UUID, run_date: date) -> int:
    """Web owns the §7.3 rule; the worker owns when. One call sweeps every klinik, so jalankan_semua runs it once."""
    cfg = config.muat()
    try:
        respons = httpx.post(f"{cfg.web_url}/api/internal/sapu-batch", headers={"X-Sedia-Token": cfg.worker_token}, timeout=SAPU_TIMEOUT_S)
        respons.raise_for_status()
    except httpx.HTTPError as e:
        raise RuntimeError(f"sapu_batch: {type(e).__name__}") from None  # request repr could carry the token header
    return 0
