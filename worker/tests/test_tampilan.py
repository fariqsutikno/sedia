from conftest import KELOMPOK
from sqlalchemy import text
from test_jobs import contoh  # noqa: F401  (fixture)

from sedia_worker import model, tampilan


def test_setiap_model_punya_nama_cara_dan_lima_cara_berbeda():
    assert set(tampilan.CARA_LAYAR) == set(model.MODEL)
    assert len(set(tampilan.CARA_LAYAR.values())) == 5


def test_kelompok_layar_ada_di_kelompok_worker():
    assert set(tampilan.KELOMPOK_LAYAR) <= set(KELOMPOK) and len(tampilan.KELOMPOK_LAYAR) == 5


def test_model_dasar_tampil_dasar_dengan_jumlah_minggu():
    m = tampilan.mode_perkiraan("ma", 47)
    assert (m["mode"], m["cara"]) == ("Dasar", "Rata-rata") and "47 minggu" in m["alasan"]
    assert tampilan.mode_perkiraan("snaive", 80)["cara"] == "Cara lama"


def test_model_ai_tampil_ai_dengan_galat_banding():
    m = tampilan.mode_perkiraan("glm", 47, 0.2, 0.3)
    assert (m["mode"], m["cara"]) == ("AI", "Ikut kalender") and "galat 20% vs 30%" in m["alasan"]
    assert "galat" not in tampilan.mode_perkiraan("glm", 47)["alasan"]


def test_registry_menyimpan_mode_per_kelompok(engine, contoh):  # noqa: F811
    with engine.connect() as c:
        modes = c.execute(text("SELECT model_kode, metrics->'mode'->>'mode' AS mode FROM model_registry "
                               "WHERE klinik_id = :k AND dipilih"), {"k": contoh}).all()
    assert modes and all(m.mode == tampilan.mode_perkiraan(m.model_kode, 1)["mode"] for m in modes)
