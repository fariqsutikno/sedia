import re
from datetime import timedelta

from sedia_worker.agregasi import mingguan
from tools.backtest.evaluasi import MINGGU_TERTAHAN
from tools.backtest.report import BATAS_ATURAN_NYATA, CATATAN_NAIF, _bagian_nyata, tulis
from tools.synth.generate import GRUP, generate
from tools.synth.kalender_stdi import kalender_stdi
from tools.synth.resep import NAMA_KELOMPOK_STDI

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
    assert "| Kelompok | Model terpilih | WAPE h1–4 pengembangan | WAPE h1–4 tertahan |" in bagian
    for judul in ("### Pita 80%", "### Latih lawan validasi (h=1)", "### Uji Diebold–Mariano (minggu tertahan)", "Cakupan tertahan semua kelompok:"):
        assert judul in bagian
    minggu = mingguan(k[["tanggal", "kode_icd10"]], kalender_stdi(k.tanggal.min().year, k.tanggal.max().year + 1)).minggu.drop_duplicates()
    assert f"{len(minggu)} minggu, {minggu.min():%Y-%m-%d} sampai {minggu.max():%Y-%m-%d};" in bagian
    assert baris.index(PERINGATAN + " Tabel ini dihitung dari data klinik nyata.") + 2 == baris.index(BATAS_ATURAN_NYATA.format(
        pengembangan=len(minggu) - MINGGU_TERTAHAN, tertahan=MINGGU_TERTAHAN, minggu=len(minggu)))
    assert CATATAN_NAIF in bagian
    assert "Di data replika (pola yang ditanam sendiri): " in teks.split("## Ringkasan\n\n")[1]
    assert "--profil stdi --log-nyata`" in teks and str(folder) not in teks
    for nama in NAMA_STDI:
        assert len([b for b in baris if b.startswith(f"| {nama} |")]) >= 2  # tabel replika + tabel nyata
    assert RAHASIA not in teks and not re.search(r"\bnan\b|\binf\b", teks, re.I)


def test_bagian_nyata_tanpa_log():
    assert _bagian_nyata(None, NAMA_KELOMPOK_STDI)[:3] == ["## Data nyata", "", "Data nyata tidak tersedia pada saat laporan ini dibuat."]


def test_data_nyata_terlalu_pendek_belum_cukup_data(tmp_path):
    folder, k = _folder_log_nyata(tmp_path)
    k[k.tanggal < k.tanggal.min() + timedelta(weeks=10)].assign(teks_asli="x", kategori_pasien="").to_csv(folder / "kunjungan.csv", index=False)
    baris = [b for b in _bagian_nyata(folder, NAMA_KELOMPOK_STDI) if b.startswith("| ") and "Kelompok" not in b and "Gabungan" not in b]
    assert len(baris) == len(NAMA_KELOMPOK_STDI) and all("| belum cukup data |" in b for b in baris)
