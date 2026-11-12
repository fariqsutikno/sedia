import re

from tools.backtest.report import tulis
from tools.synth.generate import GRUP, generate

HEADER_MODEL = "| Group | Model | WAPE h1–4 | Cakupan 80% | vs snaive | Chosen |"
HEADER_POLICY = "| Policy | Stock-out days | Unmet units | Expired Rp | Avg stock Rp | Orders |"


def test_report_enam_kelompok(tmp_path):  # AC-AI-2; weeks=60 -> snaive tak layak, tetap harus lengkap
    out = tmp_path / "r.md"
    tulis(seed=1, weeks=60, out=out)
    teks = out.read_text(encoding="utf-8")
    assert HEADER_MODEL in teks and HEADER_POLICY in teks
    assert not re.search(r"\bnan\b|\binf\b", teks, re.I)
    for g in GRUP.values():
        baris = [b for b in teks.splitlines() if b.startswith(f"| {g['nama']} |")]
        assert baris and sum("✓" in b for b in baris) == 1


NAMA_STDI = ["Batuk pilek (ISPA)", "Lambung", "Diare", "Kulit", "Nyeri & demam", "Anemia & haid", "Luka & cedera", "Gigi & mulut"]
PERINGATAN = "Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan."
RAHASIA = "teks klinik rahasia"


def _folder_log_nyata(tmp_path):
    k = generate(seed=5, weeks=60, profil="stdi").kunjungan
    folder = tmp_path / "nyata"
    folder.mkdir()
    k.assign(teks_asli=RAHASIA, kategori_pasien="mahasiswa")[["tanggal", "kode_icd10", "teks_asli", "kategori_pasien"]].to_csv(
        folder / "kunjungan.csv", index=False)
    return folder, k


def test_report_stdi_dengan_data_nyata(tmp_path):
    folder, k = _folder_log_nyata(tmp_path)
    out = tmp_path / "r.md"
    tulis(seed=1, weeks=60, out=out, profil="stdi", log_nyata=folder)
    teks = out.read_text(encoding="utf-8")
    baris = teks.splitlines()
    assert baris.count(PERINGATAN) == 1  # bagian replika
    assert baris.count(PERINGATAN + " Tabel ini dihitung dari data klinik nyata.") == 1
    bagian = teks.split("## Data nyata\n")[1]
    assert "| Kelompok | Model terpilih | WAPE h1–4 | WAPE jumlah 4 minggu | Cakupan 80% | Naif (jumlah 4 minggu) | Rata-rata (jumlah 4 minggu) |" in bagian
    assert f"{k.tanggal.min():%Y-%m-%d} sampai {k.tanggal.max():%Y-%m-%d}" in bagian
    for nama in NAMA_STDI:
        assert len([b for b in baris if b.startswith(f"| {nama} |")]) >= 2  # tabel replika + tabel nyata
    assert RAHASIA not in teks and not re.search(r"\bnan\b|\binf\b", teks, re.I)


def test_report_stdi_tanpa_data_nyata(tmp_path):
    out = tmp_path / "r.md"
    tulis(seed=1, weeks=60, out=out, profil="stdi")
    teks = out.read_text(encoding="utf-8")
    assert "## Data nyata\n\nData nyata tidak tersedia pada saat laporan ini dibuat." in teks
    assert PERINGATAN in teks
