"""Job malam AI-1/AI-2 (spec §14.1, §14.10). Satu transaksi per (klinik, job); baris job_run dicatat terpisah."""
import hashlib
from datetime import date, timedelta
from uuid import UUID

import httpx
import numpy as np
import pandas as pd
from sqlalchemy import func, text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.engine import Connection, Engine

from sedia_worker import agregasi, backtest, config, faktor, model
from sedia_worker.backtest import HasilModel
from sedia_worker.db import tabel

JOB = ("agregasi", "perkiraan", "uji_ulang", "sapu_batch")
KELOMPOK_LAINNYA = "Lainnya"
MAKS_GALAT = 500
HORIZON = backtest.HORIZON
HARI_USANG = 7
SAPU_TIMEOUT_S = 60
JOB_LINTAS_KLINIK = "sapu_batch"  # satu panggilan web menyapu semua klinik; dicatat atas klinik pertama
TAHAP_RATA_RATA = "Rata-rata pemakaian"
PESAN_TIDAK_TERSEDIA = "Perkiraan SEDIA sedang tidak tersedia; usulan memakai rata-rata pemakaian"
PESAN_DATA_BARU = "Data klinik masih kurang dari 12 bulan; perkiraan memakai rata-rata pemakaian terakhir"
PESAN_BELUM_UJI = "Kelompok ini belum punya hasil uji ulang; perkiraan memakai rata-rata pemakaian terakhir"
PESAN_STOK_MINIMUM = "Data klinik masih kurang dari 3 bulan; usulan memakai stok minimum"
VERSI_TANPA_UJI = 0  # perkiraan rata-rata sederhana (data < 12 bulan) tanpa baris model_registry
JENIS_NOTIFIKASI = "perkiraan_tidak_tersedia"
IZIN_LIHAT_KE_ATAS = ("lihat", "kerjakan", "setujui")
BARIS_PER_PAKET = 2000  # kolom × baris tetap di bawah batas 65535 parameter psycopg


def _upsert(c: Connection, nama: str, baris: list[dict], kunci: list[str]) -> int:
    if not baris:
        return 0
    t = tabel(c.engine, nama)
    ins = insert(t)
    ubah = {k: ins.excluded[k] for k in baris[0] if k not in kunci}
    ubah |= {"updated_at": func.now(), "version": t.c.version + 1}
    for i in range(0, len(baris), BARIS_PER_PAKET):
        c.execute(ins.values(baris[i:i + BARIS_PER_PAKET]).on_conflict_do_update(index_elements=kunci, set_=ubah))
    return len(baris)


def hari_ini(engine: Engine) -> date:
    with engine.connect() as c:
        return c.execute(text("SELECT (now() AT TIME ZONE 'Asia/Jakarta')::date")).scalar()


def _kelompok(c: Connection, klinik_id: UUID) -> list:
    return c.execute(text(
        "SELECT id, nama, kode_icd10_prefixes AS prefiks FROM kelompok_penyakit "
        "WHERE klinik_id = :k AND aktif AND nama <> :l ORDER BY urutan, created_at, id"), {"k": klinik_id, "l": KELOMPOK_LAINNYA}).all()


def _kalender(c: Connection, klinik_id: UUID) -> pd.DataFrame:
    return pd.DataFrame(c.execute(text(
        "SELECT nama, kode_jenis::text AS kode_jenis, mulai, selesai, berulang, tutup FROM kalender_kejadian WHERE klinik_id = :k"),
        {"k": klinik_id}).mappings().all(), columns=["nama", "kode_jenis", "mulai", "selesai", "berulang", "tutup"])


def _seri_semua(c: Connection, klinik_id: UUID, kelompok: list, kalender: pd.DataFrame) -> dict[UUID, pd.DataFrame]:
    """Seri mingguan tiap kelompok dihitung dari riwayat_kunjungan memakai awalan ICD-10 dari tabel kelompok."""
    kunjungan = pd.DataFrame(c.execute(text("SELECT tanggal, kode_icd10 FROM riwayat_kunjungan WHERE klinik_id = :k"),
                                       {"k": klinik_id}).all(), columns=["tanggal", "kode_icd10"])
    if kunjungan.empty or not kelompok:
        return {}
    m = agregasi.mingguan(kunjungan, kalender, {str(k.id): k.prefiks for k in kelompok})
    return {UUID(str(kid)): d.reset_index(drop=True) for kid, d in m.groupby("kelompok", sort=False)}


def job_agregasi(engine: Engine, klinik_id: UUID, run_date: date) -> int:
    with engine.begin() as c:
        kal = _kalender(c, klinik_id)
        seri = _seri_semua(c, klinik_id, _kelompok(c, klinik_id), kal)
        baris = [dict(klinik_id=klinik_id, kelompok_id=kid, minggu=r.minggu.date(), jumlah=None if pd.isna(r.jumlah) else int(r.jumlah),
                      hari_buka=int(r.hari_buka), outlier=bool(r.outlier))
                 for kid, d in seri.items() for r in d.itertuples()]
        n = _upsert(c, "agg_kunjungan_mingguan", baris, ["klinik_id", "kelompok_id", "minggu"])
        mutasi = pd.DataFrame(c.execute(text(
            "SELECT b.obat_id, m.jenis::text AS jenis, m.jumlah::float8 AS jumlah, m.waktu FROM mutasi_stok m "
            "JOIN batch b ON b.id = m.batch_id WHERE m.klinik_id = :k"), {"k": klinik_id}).all(),
            columns=["obat_id", "jenis", "jumlah", "waktu"])
        if not mutasi.empty:
            pakai = agregasi.pemakaian_harian(mutasi)
            baris = [dict(klinik_id=klinik_id, **{**r, "tanggal": r["tanggal"].date()}) for r in pakai.to_dict("records")]
            n += _upsert(c, "agg_pemakaian_harian", baris, ["klinik_id", "obat_id", "tanggal"])
    return n


def _hash_seri(seri: pd.DataFrame) -> str:
    return hashlib.sha256(pd.util.hash_pandas_object(seri[["minggu", "jumlah"]], index=False).to_numpy().tobytes()).hexdigest()


def job_uji_ulang(engine: Engine, klinik_id: UUID, run_date: date) -> int:
    n = 0
    with engine.begin() as c:
        kal = _kalender(c, klinik_id)
        seri_per_kelompok = _seri_semua(c, klinik_id, kelompok := _kelompok(c, klinik_id), kal)
        for k in kelompok:
            seri = seri_per_kelompok.get(k.id)
            if seri is None:
                continue
            hasil = [h for kode in model.MODEL if (h := backtest.uji_ulang(seri, kal, kode))]
            if not hasil:
                continue
            terpilih = backtest.pilih(hasil)
            dari, sampai = seri["minggu"].min().date(), seri["minggu"].max().date()
            c.execute(text("DELETE FROM backtest WHERE klinik_id = :k AND kelompok_id = :g AND run_date = :d"),
                      {"k": klinik_id, "g": k.id, "d": run_date})
            n += _upsert(c, "backtest", [dict(
                klinik_id=klinik_id, kelompok_id=k.id, model=h.model, wape=h.wape, cakupan_rentang=h.cakupan,
                pinball_10=h.pinball_10, pinball_90=h.pinball_90, wape_h1_12=h.wape_h1_12, cakupan_h1_12=h.cakupan_h1_12,
                n_origin=h.n_origin, periode=f"{dari} s/d {sampai}", dipilih=h.model == terpilih, run_date=run_date) for h in hasil],
                ["klinik_id", "kelompok_id", "model", "run_date"])
            menang = next(h for h in hasil if h.model == terpilih)
            versi = c.execute(text("SELECT coalesce(max(versi), 0) + 1 FROM model_registry WHERE klinik_id = :k AND kelompok_id = :g"),
                              {"k": klinik_id, "g": k.id}).scalar()
            c.execute(text("UPDATE model_registry SET dipilih = false, updated_at = now(), version = version + 1 "
                           "WHERE klinik_id = :k AND kelompok_id = :g AND dipilih"), {"k": klinik_id, "g": k.id})
            c.execute(tabel(engine, "model_registry").insert().values(
                klinik_id=klinik_id, kelompok_id=k.id, model_kode=terpilih, params=menang.params, trained_at=func.now(),
                data_from=dari, data_to=sampai, data_hash=_hash_seri(seri), dipilih=True, versi=versi,
                metrics=dict(wape=menang.wape, cakupan=menang.cakupan, residu={str(h): v for h, v in menang.residu.items()})))
            n += 1
    return n


def _dari_registry(r) -> HasilModel:
    m = r.metrics
    return HasilModel(r.model_kode, r.params, m["wape"], m["cakupan"], 0, 0, 0, 0, 0,
                      {int(h): v for h, v in m["residu"].items()})


def _tanpa_residu(kode: str) -> HasilModel:
    return HasilModel(kode, {}, 0, 0, 0, 0, 0, 0, 0, {h: [] for h in range(1, HORIZON + 1)})


def _faktor_baris(klinik_id, kelompok_id, faktor_, alasan, tahap_):
    return dict(klinik_id=klinik_id, kelompok_id=kelompok_id, faktor=faktor_, alasan=alasan, tahap=tahap_, dihitung_pada=func.now())


def _perkiraan(c: Connection, klinik_id: UUID, kelompok: list, seri_per_kelompok: dict, kal: pd.DataFrame, registry: dict) -> int:
    n = 0
    bulan = faktor.bulan_data(next(iter(seri_per_kelompok.values()))) if seri_per_kelompok else 0.0
    tahap = faktor.tahap(bulan)
    faktor_rows = []
    for k in kelompok:
        if tahap == "Stok minimum" or k.id not in seri_per_kelompok:
            faktor_rows.append(_faktor_baris(klinik_id, k.id, 1, PESAN_STOK_MINIMUM, "Stok minimum"))
            continue
        seri = seri_per_kelompok[k.id]
        r = registry.get(k.id) if tahap == "Perkiraan SEDIA" else None
        tahap_k = tahap if r or tahap != "Perkiraan SEDIA" else TAHAP_RATA_RATA
        hasil = _dari_registry(r) if r else _tanpa_residu("ma")
        yhat = model.ramal(hasil.model, seri, kal, HORIZON, hasil.params)
        bawah, atas, kasar = backtest.interval(hasil, yhat)
        senin = seri["minggu"].iloc[-1]
        n += _upsert(c, "perkiraan", [dict(
            klinik_id=klinik_id, kelompok_id=k.id, minggu=(senin + timedelta(weeks=h)).date(), h=h,
            angka=float(yhat[h - 1]), batas_bawah=float(bawah[h - 1]), batas_atas=float(atas[h - 1]),
            model=hasil.model, model_versi=r.versi if r else VERSI_TANPA_UJI, kasar=bool(kasar)) for h in range(1, HORIZON + 1)],
            ["klinik_id", "kelompok_id", "minggu"])
        c.execute(text("DELETE FROM perkiraan WHERE klinik_id = :k AND kelompok_id = :g AND minggu <> ALL(:m)"),
                  {"k": klinik_id, "g": k.id, "m": [(senin + timedelta(weeks=h)).date() for h in range(1, HORIZON + 1)]})
        if r:
            f, alasan = faktor.hitung_faktor(k.nama, seri, yhat, model.kontribusi_kejadian(hasil.model, seri, kal, HORIZON))
            faktor_rows.append(_faktor_baris(klinik_id, k.id, f, alasan, tahap))
        else:
            faktor_rows.append(_faktor_baris(klinik_id, k.id, 1, PESAN_DATA_BARU if tahap != "Perkiraan SEDIA" else PESAN_BELUM_UJI, tahap_k))
    _upsert(c, "faktor_kelompok", faktor_rows, ["klinik_id", "kelompok_id"])
    return n


def _registry_terpilih(c: Connection, klinik_id: UUID) -> dict:
    return {r.kelompok_id: r for r in c.execute(text(
        "SELECT kelompok_id, model_kode, params, metrics, versi FROM model_registry WHERE klinik_id = :k AND dipilih"),
        {"k": klinik_id}).all()}


def job_perkiraan(engine: Engine, klinik_id: UUID, run_date: date) -> int:
    try:
        with engine.connect() as c:
            kelompok, kal = _kelompok(c, klinik_id), _kalender(c, klinik_id)
            seri = _seri_semua(c, klinik_id, kelompok, kal)
            punya_registry = bool(_registry_terpilih(c, klinik_id))
        bulan = faktor.bulan_data(next(iter(seri.values()))) if seri else 0.0
        if not punya_registry and faktor.tahap(bulan) == "Perkiraan SEDIA":
            job_uji_ulang(engine, klinik_id, run_date)
        with engine.begin() as c:
            return _perkiraan(c, klinik_id, kelompok, seri, kal, _registry_terpilih(c, klinik_id))
    except Exception:
        _turun_ke_rata_rata(engine, klinik_id, run_date)
        raise


def _turun_ke_rata_rata(engine: Engine, klinik_id: UUID, run_date: date) -> None:
    """§14.10: perkiraan lama dipertahankan; baru bila sudah > 7 hari, tahap turun + admin diberi tahu."""
    with engine.begin() as c:
        terakhir = c.execute(text("SELECT max(run_date) FROM job_run WHERE klinik_id = :k AND job = 'perkiraan' AND status = 'berhasil'"),
                             {"k": klinik_id}).scalar()
        if terakhir and run_date - terakhir <= timedelta(days=HARI_USANG):
            return
        _upsert(c, "faktor_kelompok", [_faktor_baris(klinik_id, k.id, 1, PESAN_TIDAK_TERSEDIA, TAHAP_RATA_RATA)
                                       for k in _kelompok(c, klinik_id)], ["klinik_id", "kelompok_id"])
        c.execute(text(
            "INSERT INTO notifikasi (klinik_id, pengguna_id, jenis, judul) "
            "SELECT :k, u.id, :j, :t FROM pengguna u JOIN paket p ON p.id = u.paket_id "
            "WHERE u.klinik_id = :k AND u.aktif AND p.izin ->> 'pengaturan' = ANY(:izin) "
            "AND NOT EXISTS (SELECT 1 FROM notifikasi n WHERE n.pengguna_id = u.id AND n.jenis = :j AND NOT n.dibaca)"),
            {"k": klinik_id, "j": JENIS_NOTIFIKASI, "t": PESAN_TIDAK_TERSEDIA + ".", "izin": list(IZIN_LIHAT_KE_ATAS)})


def job_sapu_batch(engine: Engine, klinik_id: UUID, run_date: date) -> int:
    """Web owns the §7.3 rule; the worker owns when. One call sweeps every klinik, so jalankan_semua runs it once."""
    cfg = config.muat()
    try:
        r = httpx.post(f"{cfg.web_url}/api/internal/sapu-batch", headers={"X-Sedia-Token": cfg.worker_token}, timeout=SAPU_TIMEOUT_S)
        r.raise_for_status()
    except httpx.HTTPError as e:
        raise RuntimeError(f"sapu_batch: {type(e).__name__}") from None  # request repr could carry the token header
    return 0


_BADAN = {n: globals()[f"job_{n}"] for n in JOB}


def jalankan(engine: Engine, job: str, klinik_id: UUID, run_date: date) -> int:
    kunci = dict(k=klinik_id, j=job, d=run_date)
    try:
        _catat_mulai(engine, kunci)
    except Exception:
        return 0  # DB tak terjangkau: tak ada tempat mencatat; jalankan tak pernah melempar
    try:
        baris, status, galat = _BADAN[job](engine, klinik_id, run_date), "berhasil", None
    except Exception as e:
        baris, status, galat = None, "gagal", (f"{type(e).__name__}: {e}")[:MAKS_GALAT]
    with engine.begin() as c:
        c.execute(text("UPDATE job_run SET status = :s, baris = :b, galat = :g, selesai = now(), updated_at = now(), "
                       "version = version + 1 WHERE klinik_id = :k AND job = :j AND run_date = :d"),
                  dict(kunci, s=status, b=baris, g=galat))
    return baris or 0


def _catat_mulai(engine: Engine, kunci: dict) -> None:
    with engine.begin() as c:
        c.execute(text(
            "INSERT INTO job_run (klinik_id, job, run_date, status, mulai) VALUES (:k, :j, :d, 'berjalan', now()) "
            "ON CONFLICT (klinik_id, job, run_date) DO UPDATE SET status = 'berjalan', mulai = now(), selesai = NULL, "
            "baris = NULL, galat = NULL, updated_at = now(), version = job_run.version + 1"), kunci)


def semua_klinik(engine: Engine) -> list[UUID]:
    with engine.connect() as c:
        return [r[0] for r in c.execute(text("SELECT id FROM klinik ORDER BY created_at, id"))]


def jalankan_semua(engine: Engine, job: str, run_date: date | None = None) -> list[dict]:
    run_date = run_date or hari_ini(engine)
    hasil = []
    klinik = semua_klinik(engine)
    for kid in klinik[:1] if job == JOB_LINTAS_KLINIK else klinik:
        jalankan(engine, job, kid, run_date)
        with engine.connect() as c:
            row = c.execute(text("SELECT status, baris FROM job_run WHERE klinik_id = :k AND job = :j AND run_date = :d"),
                            {"k": kid, "j": job, "d": run_date}).first()
        # tanpa baris job_run: pencatatan gagal, jangan melempar
        hasil.append({"klinik_id": str(kid), "status": row[0] if row else "gagal", "baris": row[1] if row else 0})
    return hasil


def malam(engine: Engine, run_date: date | None = None) -> None:
    for job in ("agregasi", "perkiraan"):
        jalankan_semua(engine, job, run_date)


def terakhir(engine: Engine) -> list[dict]:
    with engine.connect() as c:
        return [{**r, "klinik_id": str(r["klinik_id"]), "run_date": str(r["run_date"]),
                 "mulai": r["mulai"].isoformat(), "selesai": r["selesai"] and r["selesai"].isoformat()}
                for r in c.execute(text(
                    "SELECT DISTINCT ON (klinik_id, job) klinik_id, job, run_date, status, mulai, selesai, baris, galat "
                    "FROM job_run ORDER BY klinik_id, job, run_date DESC")).mappings()]
