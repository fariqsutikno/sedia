"""Satu-satunya modul worker yang menulis SQL. Fungsi menerima dan mengembalikan nilai domain biasa."""
from dataclasses import dataclass
from datetime import date
from uuid import UUID

import pandas as pd
from sqlalchemy import func, select, text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.engine import Connection, Engine

from sedia_worker.db import tabel

KELOMPOK_LAINNYA = "Lainnya"
JENIS_NOTIFIKASI = "perkiraan_tidak_tersedia"
IZIN_LIHAT_KE_ATAS = ("lihat", "kerjakan", "setujui")
BARIS_PER_PAKET = 2000  # kolom × baris tetap di bawah batas 65535 parameter psycopg
KOLOM_KALENDER = ["nama", "kode_jenis", "mulai", "selesai", "berulang", "tutup"]


@dataclass(frozen=True)
class Kelompok:
    id: UUID
    nama: str
    prefiks: list[str]


def hari_ini(engine: Engine, zona: str) -> date:
    with engine.connect() as c:
        return c.execute(text("SELECT (now() AT TIME ZONE :zona)::date"), {"zona": zona}).scalar()


def semua_klinik(engine: Engine) -> list[UUID]:
    with engine.connect() as c:
        return [r[0] for r in c.execute(text("SELECT id FROM klinik ORDER BY created_at, id"))]


def mode_data_klinik(engine: Engine, klinik_id: UUID) -> str | None:
    with engine.connect() as c:
        return c.execute(text("SELECT mode_data::text FROM klinik WHERE id = :k"), {"k": klinik_id}).scalar()


def upsert(c: Connection, nama: str, baris: list[dict], kunci: list[str]) -> int:
    if not baris:
        return 0
    t = tabel(c.engine, nama)
    ins = insert(t)
    ubah = {k: ins.excluded[k] for k in baris[0] if k not in kunci}
    ubah |= {"updated_at": func.now(), "version": t.c.version + 1}
    for awal in range(0, len(baris), BARIS_PER_PAKET):
        c.execute(ins.values(baris[awal:awal + BARIS_PER_PAKET]).on_conflict_do_update(index_elements=kunci, set_=ubah))
    return len(baris)


def ada_riwayat(c: Connection, nama: str, klinik_id: UUID) -> bool:
    t = tabel(c.engine, nama)
    return c.execute(select(t.c.klinik_id).where(t.c.klinik_id == klinik_id).limit(1)).first() is not None


def tambah_riwayat(c: Connection, nama: str, klinik_id: UUID, baris: list[dict]) -> None:
    c.execute(tabel(c.engine, nama).insert(), [{"klinik_id": klinik_id, **b} for b in baris])


def kelompok_aktif(c: Connection, klinik_id: UUID) -> list[Kelompok]:
    baris = c.execute(text(
        "SELECT id, nama, kode_icd10_prefixes AS prefiks FROM kelompok_penyakit "
        "WHERE klinik_id = :k AND aktif AND nama <> :l ORDER BY urutan, created_at, id"),
        {"k": klinik_id, "l": KELOMPOK_LAINNYA}).all()
    return [Kelompok(b.id, b.nama, b.prefiks) for b in baris]


def kalender_kejadian(c: Connection, klinik_id: UUID) -> pd.DataFrame:
    return pd.DataFrame(c.execute(text(
        "SELECT nama, kode_jenis::text AS kode_jenis, mulai, selesai, berulang, tutup FROM kalender_kejadian WHERE klinik_id = :k"),
        {"k": klinik_id}).mappings().all(), columns=KOLOM_KALENDER)


def riwayat_kunjungan(c: Connection, klinik_id: UUID) -> pd.DataFrame:
    return pd.DataFrame(c.execute(text("SELECT tanggal, kode_icd10 FROM riwayat_kunjungan WHERE klinik_id = :k"),
                                  {"k": klinik_id}).all(), columns=["tanggal", "kode_icd10"])


def mutasi_stok(c: Connection, klinik_id: UUID) -> pd.DataFrame:
    return pd.DataFrame(c.execute(text(
        "SELECT b.obat_id, m.jenis::text AS jenis, m.jumlah::float8 AS jumlah, m.waktu FROM mutasi_stok m "
        "JOIN batch b ON b.id = m.batch_id WHERE m.klinik_id = :k"), {"k": klinik_id}).all(),
        columns=["obat_id", "jenis", "jumlah", "waktu"])


def tak_terlayani(c: Connection, klinik_id: UUID) -> pd.DataFrame:
    """Selisih diminta − diberikan per obat dari kunjungan selesai (kolom jsonb `kunjungan.tak_terlayani`)."""
    return pd.DataFrame(c.execute(text(
        "SELECT (t->>'obatId')::uuid AS obat_id, coalesce(k.selesai, k.mulai) AS waktu, "
        "(t->>'diminta')::float8 - (t->>'diberikan')::float8 AS jumlah "
        "FROM kunjungan k, jsonb_array_elements(coalesce(k.tak_terlayani, '[]'::jsonb)) t "
        "WHERE k.klinik_id = :k AND k.status = 'selesai'"), {"k": klinik_id}).all(),
        columns=["obat_id", "waktu", "jumlah"])


def hapus_backtest_hari_ini(c: Connection, klinik_id: UUID, kelompok_id: UUID, run_date: date) -> None:
    c.execute(text("DELETE FROM backtest WHERE klinik_id = :k AND kelompok_id = :g AND run_date = :d"),
              {"k": klinik_id, "g": kelompok_id, "d": run_date})


def ganti_model_terpilih(c: Connection, klinik_id: UUID, kelompok_id: UUID, baris: dict) -> None:
    """Versi baru jadi satu-satunya model terpilih kelompok; versi lama tetap tercatat."""
    kunci = {"k": klinik_id, "g": kelompok_id}
    versi = c.execute(text("SELECT coalesce(max(versi), 0) + 1 FROM model_registry WHERE klinik_id = :k AND kelompok_id = :g"), kunci).scalar()
    c.execute(text("UPDATE model_registry SET dipilih = false, updated_at = now(), version = version + 1 "
                   "WHERE klinik_id = :k AND kelompok_id = :g AND dipilih"), kunci)
    c.execute(tabel(c.engine, "model_registry").insert().values(
        klinik_id=klinik_id, kelompok_id=kelompok_id, trained_at=func.now(), dipilih=True, versi=versi, **baris))


def model_terpilih(c: Connection, klinik_id: UUID) -> dict[UUID, dict]:
    baris = c.execute(text(
        "SELECT kelompok_id, model_kode, params, metrics, versi FROM model_registry WHERE klinik_id = :k AND dipilih"),
        {"k": klinik_id}).mappings().all()
    return {b["kelompok_id"]: dict(b) for b in baris}


def hapus_perkiraan_usang(c: Connection, klinik_id: UUID, kelompok_id: UUID, minggu_berlaku: list[date]) -> None:
    c.execute(text("DELETE FROM perkiraan WHERE klinik_id = :k AND kelompok_id = :g AND minggu <> ALL(:m)"),
              {"k": klinik_id, "g": kelompok_id, "m": minggu_berlaku})


def perkiraan_berhasil_terakhir(c: Connection, klinik_id: UUID) -> date | None:
    return c.execute(text("SELECT max(run_date) FROM job_run WHERE klinik_id = :k AND job = 'perkiraan' AND status = 'berhasil'"),
                     {"k": klinik_id}).scalar()


def beri_tahu_perkiraan_tidak_tersedia(c: Connection, klinik_id: UUID, judul: str) -> None:
    """Satu notifikasi belum-dibaca per admin; tidak diulang selama yang lama belum dibaca."""
    c.execute(text(
        "INSERT INTO notifikasi (klinik_id, pengguna_id, jenis, judul) "
        "SELECT :k, u.id, :j, :t FROM pengguna u JOIN paket p ON p.id = u.paket_id "
        "WHERE u.klinik_id = :k AND u.aktif AND p.izin ->> 'pengaturan' = ANY(:izin) "
        "AND NOT EXISTS (SELECT 1 FROM notifikasi n WHERE n.pengguna_id = u.id AND n.jenis = :j AND NOT n.dibaca)"),
        {"k": klinik_id, "j": JENIS_NOTIFIKASI, "t": judul, "izin": list(IZIN_LIHAT_KE_ATAS)})


def catat_job_mulai(engine: Engine, klinik_id: UUID, job: str, run_date: date) -> None:
    with engine.begin() as c:
        c.execute(text(
            "INSERT INTO job_run (klinik_id, job, run_date, status, mulai) VALUES (:k, :j, :d, 'berjalan', now()) "
            "ON CONFLICT (klinik_id, job, run_date) DO UPDATE SET status = 'berjalan', mulai = now(), selesai = NULL, "
            "baris = NULL, galat = NULL, updated_at = now(), version = job_run.version + 1"),
            {"k": klinik_id, "j": job, "d": run_date})


def catat_job_selesai(engine: Engine, klinik_id: UUID, job: str, run_date: date, status: str, baris: int | None, galat: str | None) -> None:
    with engine.begin() as c:
        c.execute(text("UPDATE job_run SET status = :s, baris = :b, galat = :g, selesai = now(), updated_at = now(), "
                       "version = version + 1 WHERE klinik_id = :k AND job = :j AND run_date = :d"),
                  {"k": klinik_id, "j": job, "d": run_date, "s": status, "b": baris, "g": galat})


def status_job(engine: Engine, klinik_id: UUID, job: str, run_date: date) -> tuple[str, int | None] | None:
    with engine.connect() as c:
        baris = c.execute(text("SELECT status, baris FROM job_run WHERE klinik_id = :k AND job = :j AND run_date = :d"),
                          {"k": klinik_id, "j": job, "d": run_date}).first()
    return (baris[0], baris[1]) if baris else None


def job_terakhir_per_klinik(engine: Engine) -> list[dict]:
    with engine.connect() as c:
        baris = c.execute(text(
            "SELECT DISTINCT ON (klinik_id, job) klinik_id, job, run_date, status, mulai, selesai, baris, galat "
            "FROM job_run ORDER BY klinik_id, job, run_date DESC")).mappings().all()
    return [{**b, "klinik_id": str(b["klinik_id"]), "run_date": str(b["run_date"]),
             "mulai": b["mulai"].isoformat(), "selesai": b["selesai"] and b["selesai"].isoformat()} for b in baris]


