import uuid
from datetime import date, timedelta

import pandas as pd
import pytest
from conftest import KELOMPOK
from fastapi.testclient import TestClient
from sqlalchemy import text

from sedia_worker import cli, jadwal_job, model, simpan
from sedia_worker.app import app
from tools.synth.generate import generate

HARI = date(2026, 11, 2)
MINGGU_UJI = 61  # cukup untuk semua jalur job; 156 minggu memperlambat uji_ulang
TIDAK_TERSEDIA = "Perkiraan SEDIA sedang tidak tersedia; usulan memakai rata-rata pemakaian"


def _n(engine, sql, **p):
    with engine.connect() as c:
        return c.execute(text(sql), p).scalar()


@pytest.fixture
def contoh(engine, klinik_id):
    # Satu-satunya tempat bersih-bersih: baris turunan harus hilang sebelum fixture klinik_id menghapus klinik.
    cli.isi_contoh(engine, str(klinik_id), HARI, minggu=MINGGU_UJI)
    yield klinik_id
    _bersihkan(engine, klinik_id)


def _bersihkan(engine, kid):
    with engine.begin() as c:
        for t in ("notifikasi", "pengguna", "paket", "faktor_kelompok", "perkiraan", "backtest", "model_registry", "job_run",
                  "agg_kunjungan_mingguan", "agg_pemakaian_harian", "riwayat_kunjungan", "kalender_kejadian"):
            c.execute(text(f"DELETE FROM {t} WHERE klinik_id = :k"), {"k": kid})


def test_idempoten(engine, contoh):
    sebelum = _n(engine, "SELECT count(*) FROM perkiraan WHERE klinik_id = :k", k=contoh)
    for _ in range(2):
        jadwal_job.jalankan(engine, "perkiraan", contoh, HARI)
    assert _n(engine, "SELECT count(*) FROM perkiraan WHERE klinik_id = :k", k=contoh) == sebelum == 24
    assert _n(engine, "SELECT count(*) FROM job_run WHERE klinik_id = :k AND job = 'perkiraan'", k=contoh) == 1


def test_isi_contoh_hanya_mode_contoh(engine, klinik_id):
    with engine.begin() as c:
        c.execute(text("UPDATE klinik SET mode_data = 'asli' WHERE id = :k"), {"k": klinik_id})
    with pytest.raises(SystemExit) as e:
        cli.isi_contoh(engine, str(klinik_id), HARI)
    assert e.value.code
    assert _n(engine, "SELECT count(*) FROM riwayat_kunjungan WHERE klinik_id = :k", k=klinik_id) == 0


def test_perkiraan_empat_minggu_per_kelompok(engine, contoh):
    with engine.connect() as c:
        baris = c.execute(text("SELECT kelompok_id, angka, batas_bawah, batas_atas FROM perkiraan WHERE klinik_id = :k"),
                          {"k": contoh}).all()
    assert len(baris) == 24 and len({b.kelompok_id for b in baris}) == 6
    assert all(0 <= b.batas_bawah <= b.angka <= b.batas_atas for b in baris)
    assert _n(engine, "SELECT count(*) FROM faktor_kelompok WHERE klinik_id = :k AND tahap = 'Perkiraan SEDIA'", k=contoh) == 6
    assert _n(engine, "SELECT count(*) FROM model_registry WHERE klinik_id = :k AND dipilih", k=contoh) == 6


def _ulang_mundur(engine, kid, hari):
    with engine.begin() as c:
        c.execute(text("UPDATE job_run SET run_date = run_date - :h WHERE klinik_id = :k AND job = 'perkiraan'"),
                  {"h": hari, "k": kid})


def test_gagal_menyimpan_perkiraan_lama(engine, contoh, monkeypatch):
    def lama():
        with engine.connect() as c:
            return c.execute(text("SELECT minggu, angka, version FROM perkiraan WHERE klinik_id = :k ORDER BY 1, 2"), {"k": contoh}).all()
    awal = lama()
    monkeypatch.setattr(model, "ramal", lambda *a, **k: (_ for _ in ()).throw(RuntimeError("rusak")))
    jadwal_job.jalankan(engine, "perkiraan", contoh, HARI + timedelta(days=1))
    with engine.connect() as c:
        st, galat = c.execute(text(
            "SELECT status, galat FROM job_run WHERE klinik_id = :k AND job = 'perkiraan' AND run_date = :d"),
            {"k": contoh, "d": HARI + timedelta(days=1)}).one()
    assert (st, bool(galat)) == ("gagal", True)
    assert lama() == awal
    assert _n(engine, "SELECT count(*) FROM faktor_kelompok WHERE klinik_id = :k AND tahap = 'Perkiraan SEDIA'", k=contoh) == 6

    # Sukses terakhir (HARI) sekarang 8 hari lalu.
    _ulang_mundur(engine, contoh, 8)
    with engine.begin() as c:
        paket, orang = uuid.uuid4(), uuid.uuid4()
        c.execute(text("INSERT INTO paket (id, klinik_id, nama, jenis, izin) VALUES (:p, :k, 'Uji', 'klinik', '{\"pengaturan\":\"lihat\"}')"),
                  {"p": paket, "k": contoh})
        c.execute(text("INSERT INTO pengguna (id, klinik_id, nama, username, password_hash, paket_id) VALUES (:u, :k, 'A', :n, 'x', :p)"),
                  {"u": orang, "k": contoh, "n": f"u{orang.hex[:8]}", "p": paket})
    jadwal_job.jalankan(engine, "perkiraan", contoh, HARI + timedelta(days=1))
    assert _n(engine, "SELECT count(*) FROM faktor_kelompok WHERE klinik_id = :k AND tahap = 'Rata-rata pemakaian' AND faktor = 1", k=contoh) == len(KELOMPOK)
    assert _n(engine, "SELECT count(*) FROM notifikasi WHERE klinik_id = :k AND judul = :j", k=contoh, j=TIDAK_TERSEDIA + ".") == 1
    assert _n(engine, "SELECT count(*) FROM perkiraan WHERE klinik_id = :k", k=contoh) == 24


def test_tak_terlayani_dari_kunjungan_dibaca_tanpa_galat_sql(engine, klinik_id):
    with engine.connect() as c:
        d = simpan.tak_terlayani(c, klinik_id)
    assert d.empty and list(d.columns) == ["obat_id", "waktu", "jumlah"]


def test_klinik_baru_tanpa_perkiraan(engine, klinik_id):
    s = generate(42, 8)
    with engine.begin() as c:
        c.execute(text("INSERT INTO riwayat_kunjungan (klinik_id, tanggal, kode_icd10, sumber) VALUES (:k, :t, :c, 'contoh')"),
                  [{"k": klinik_id, "t": t.date(), "c": c_} for t, c_ in zip(pd.to_datetime(s.kunjungan.tanggal), s.kunjungan.kode_icd10)])
    try:
        jadwal_job.jalankan(engine, "agregasi", klinik_id, HARI)
        assert jadwal_job.jalankan(engine, "perkiraan", klinik_id, HARI) == 0
        assert _n(engine, "SELECT count(*) FROM perkiraan WHERE klinik_id = :k", k=klinik_id) == 0
        assert _n(engine, "SELECT count(*) FROM faktor_kelompok WHERE klinik_id = :k AND tahap = 'Stok minimum' AND faktor = 1", k=klinik_id) == len(KELOMPOK)
    finally:
        _bersihkan(engine, klinik_id)


def test_api_jalankan(engine, monkeypatch):
    monkeypatch.setenv("SEDIA_WORKER_TOKEN", "benar")
    monkeypatch.setenv("DATABASE_URL", str(engine.url.render_as_string(hide_password=False)).replace("postgresql+psycopg", "postgres"))
    k, h = TestClient(app), {"X-Sedia-Token": "benar"}
    assert k.post("/jobs/agregasi/jalankan").status_code == 401
    r = k.post("/jobs/agregasi/jalankan", headers=h)
    assert r.status_code == 200 and r.json()["job"] == "agregasi" and isinstance(r.json()["hasil"], list)
    r = k.post("/jobs/xyz/jalankan", headers=h)
    assert r.status_code == 404 and r.json()["kode"] == "TIDAK_DITEMUKAN"
    assert k.get("/jobs", headers=h).status_code == 200


def test_perkiraan_minggu_lama_dibuang(engine, contoh):
    with engine.connect() as c:
        akhir = c.execute(text("SELECT max(tanggal) FROM riwayat_kunjungan WHERE klinik_id = :k"), {"k": contoh}).scalar()
    with engine.begin() as c:
        c.execute(text("INSERT INTO riwayat_kunjungan (klinik_id, tanggal, kode_icd10, sumber) "
                       "SELECT :k, d::date, 'J06.9', 'contoh' FROM generate_series(cast(:a as date) + 1, cast(:a as date) + 14, '1 day') d"),
                  {"k": contoh, "a": akhir})
    jadwal_job.jalankan(engine, "agregasi", contoh, HARI + timedelta(days=1))
    jadwal_job.jalankan(engine, "perkiraan", contoh, HARI + timedelta(days=1))
    assert _n(engine, "SELECT count(*) FROM perkiraan WHERE klinik_id = :k", k=contoh) == 24
    assert _n(engine, "SELECT count(*) FROM (SELECT 1 FROM perkiraan WHERE klinik_id = :k GROUP BY kelompok_id, h HAVING count(*) > 1) x", k=contoh) == 0


def _riwayat(engine, kid):
    with engine.connect() as c:
        return c.execute(text("SELECT tanggal, sumber, teks_asli, penjamin, kategori_pasien FROM riwayat_kunjungan WHERE klinik_id = :k"),
                         {"k": kid}).all()


def test_isi_contoh_tanpa_log_nyata(engine, klinik_id):
    try:
        cli.isi_contoh(engine, str(klinik_id), HARI, minggu=30, profil="stdi")
        baris = _riwayat(engine, klinik_id)
        assert baris and max(b.tanggal for b in baris) < HARI
        assert {b.sumber for b in baris} == {"contoh"}
    finally:
        _bersihkan(engine, klinik_id)


def test_isi_contoh_dengan_log_nyata(engine, klinik_id, tmp_path):
    pertama = date(2026, 6, 3)  # Rabu; replika harus berakhir Minggu 31 Mei
    log = tmp_path / "log"
    log.mkdir()
    pd.DataFrame({"tanggal": ["2026-06-03", "2026-06-04", "2026-06-10"], "kode_icd10": ["J06.9", "K30", "R50.9"],
                  "teks_asli": ["batuk", "maag", "demam"], "kategori_pasien": [" Mahasiswa ", "pegawai", "istri ustadz Fulan"]}).to_csv(
        log / "kunjungan.csv", index=False)
    replika = generate(cli.SEED_CONTOH, 30, date(2026, 6, 1) - timedelta(weeks=30), "stdi").kunjungan
    try:
        cli.isi_contoh(engine, str(klinik_id), HARI, minggu=30, profil="stdi", log_nyata=log)
        baris = _riwayat(engine, klinik_id)
        nyata = [b for b in baris if b.penjamin is None]
        assert len(baris) == len(replika) + 3 and len(nyata) == 3
        assert max(b.tanggal for b in baris if b.penjamin is not None) < pertama == min(b.tanggal for b in nyata)
        assert {b.sumber for b in baris} == {"contoh"}
        assert all(b.teks_asli is None for b in nyata)
        assert sorted(b.kategori_pasien for b in nyata) == ["lainnya", "mahasiswa", "pegawai"]
        assert not any("ustadz" in str(v) or "Fulan" in str(v) for b in baris for v in b)
        assert _n(engine, "SELECT max(selesai) FROM kalender_kejadian WHERE klinik_id = :k", k=klinik_id).year >= 2027
    finally:
        _bersihkan(engine, klinik_id)


def _log_nyata(tmp_path, pertama: str):
    log = tmp_path / "log"
    log.mkdir()
    pd.DataFrame({"tanggal": [pertama], "kode_icd10": ["J06.9"], "teks_asli": ["batuk"], "kategori_pasien": ["mahasiswa"]}).to_csv(
        log / "kunjungan.csv", index=False)
    return log


def test_mulai_replika_berakhir_minggu_sebelum_minggu_nyata():
    for pertama in (date(2025, 12, 15), date(2025, 12, 21)):  # Senin dan Minggu di minggu yang sama
        akhir = cli.mulai_replika(pertama, cli.MINGGU_CONTOH) + timedelta(weeks=cli.MINGGU_CONTOH, days=-1)
        assert akhir == date(2025, 12, 14)


@pytest.mark.lambat  # panjang bawaan 156 minggu: 5-7 menit per kasus; jalankan dengan -m lambat
@pytest.mark.parametrize("pertama", ["2025-12-15", "2025-12-21"])
def test_isi_contoh_log_nyata_panjang_bawaan(engine, klinik_id, tmp_path, pertama):
    try:
        cli.isi_contoh(engine, str(klinik_id), HARI, profil="stdi", log_nyata=_log_nyata(tmp_path, pertama))
        baris = _riwayat(engine, klinik_id)
        assert max(b.tanggal for b in baris if b.penjamin is not None) == date(2025, 12, 14)
        assert [b.tanggal for b in baris if b.penjamin is None] == [date.fromisoformat(pertama)]
    finally:
        _bersihkan(engine, klinik_id)


def test_isi_contoh_kedua_kali(engine, klinik_id, tmp_path, capsys):
    try:
        cli.isi_contoh(engine, str(klinik_id), HARI, minggu=30, profil="stdi")
        sebelum = len(_riwayat(engine, klinik_id))
        capsys.readouterr()
        cli.isi_contoh(engine, str(klinik_id), HARI, minggu=30, profil="stdi")  # tanpa log nyata: dilewati, tapi operator diberi tahu
        assert "Riwayat klinik ini sudah terisi; data contoh tidak dimuat ulang." in capsys.readouterr().out
        assert len(_riwayat(engine, klinik_id)) == sebelum
        with pytest.raises(SystemExit, match="sudah terisi"):
            cli.isi_contoh(engine, str(klinik_id), HARI, minggu=30, profil="stdi", log_nyata=_log_nyata(tmp_path, "2026-06-03"))
        assert len(_riwayat(engine, klinik_id)) == sebelum
    finally:
        _bersihkan(engine, klinik_id)
