"""Laporan uji ulang (spec §14.5): tabel model per kelompok, simulasi kebijakan, ringkasan."""
import argparse
from pathlib import Path

import pandas as pd

from sedia_worker import faktor as faktor_mod
from sedia_worker import model, simulasi
from sedia_worker.agregasi import mingguan
from sedia_worker.backtest import _jalankan, indeks_origin, interval, pilih, uji_ulang
from tools.synth.generate import GRUP, generate
from tools.synth.kalender_stdi import kalender_stdi
from tools.synth.resep import NAMA_KELOMPOK_STDI, OBAT, OBAT_STDI, RESEP, resep_stdi

MINGGU_SIMULASI = 26
Z_PILIHAN = (1.65, 2.05, 2.33)  # tingkat layanan 95%, 98%, 99%: harga ketersediaan dalam nilai stok
PERINGATAN_REPLIKA = "Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan."
PERINGATAN_NYATA = PERINGATAN_REPLIKA + " Tabel ini dihitung dari data klinik nyata."
BATAS_ATURAN_NYATA = ("Aturan model (musim tahunan dimatikan, batas ramalan, minimum riwayat) disetel pada {minggu} minggu yang sama, "
                      "jadi angka ini bukan uji pada data yang belum pernah dilihat.")
CATATAN_NAIF = ("Naif (pakai minggu lalu) hanya pembanding, bukan kandidat model; "
                "di beberapa kelompok ia lebih tepat daripada model terpilih.")
BELUM_CUKUP = "belum cukup data"


def _persen(x: float | None) -> str:
    return "—" if x is None or x != x else f"{x * 100:.0f}%"


def _rupiah(x: int) -> str:
    return "Rp " + f"{x:,}".replace(",", ".")


def _tabel_profil(profil: str):
    """(kunci kelompok -> nama tampilan, tabel obat, template resep) milik profil data."""
    if profil == "stdi":
        return NAMA_KELOMPOK_STDI, OBAT_STDI, resep_stdi()
    return {k: g["nama"] for k, g in GRUP.items()}, OBAT, RESEP


def _uji_semua(seri, kalender):
    return [h for h in (uji_ulang(seri, kalender, k) for k in model.MODEL) if h]


def _faktor_sedia(synth, minggu, nama_grup):
    """Faktor tiap kelompok pada tiap tanggal pesan, hanya dari data sebelum tanggal itu.
    Model dipilih sekali per kelompok lewat uji ulang data sampai awal jendela simulasi (bukan tiap bulan: hemat waktu)."""
    mulai, akhir = simulasi.jendela(synth, minggu)
    tgl = pd.to_datetime(synth.kunjungan["tanggal"])

    def seri_sebelum(d):
        return mingguan(synth.kunjungan[tgl < pd.Timestamp(d)], synth.kalender)

    awal = seri_sebelum(mulai)
    hasil = {}
    for kunci, nama in nama_grup.items():
        seri = awal[awal.kelompok == kunci].reset_index(drop=True)
        uji = _uji_semua(seri, synth.kalender)
        pilihan = next(h for h in uji if h.model == pilih(uji)) if uji else None
        hasil[kunci] = (nama, pilihan)
    faktor = {k: {} for k in nama_grup}
    for d in simulasi.tanggal_pesan(mulai, akhir):
        sebelum = seri_sebelum(d)
        for kunci, (nama, pilihan) in hasil.items():
            seri = sebelum[sebelum.kelompok == kunci].reset_index(drop=True)
            if pilihan is None:
                faktor[kunci][d] = (1.0, None)
                continue
            ramalan = model.ramal(pilihan.model, seri, synth.kalender, h=4, params=pilihan.params)
            _, atas, kasar = interval(pilihan, ramalan)
            rasio = None if kasar or ramalan.sum() == 0 else float((atas.sum() - ramalan.sum()) / ramalan.sum())
            faktor[kunci][d] = (faktor_mod.hitung_faktor(nama, pilihan.model, seri, ramalan, {})[0], rasio)
    return faktor


def _tabel_model(synth, seri_semua, nama_grup):
    baris, tulisan_ringkas = [], []
    for kunci, nama in nama_grup.items():
        seri = seri_semua[seri_semua.kelompok == kunci].reset_index(drop=True)
        uji = _uji_semua(seri, synth.kalender)
        pilihan = pilih(uji)
        wape_snaive = next((h.wape for h in uji if h.model == "snaive"), None)
        for h in uji:
            vs = "—" if wape_snaive is None else f"{(h.wape / wape_snaive - 1) * 100:+.0f}%"
            baris.append(f"| {nama} | {h.model} | {_persen(h.wape)} | {_persen(h.cakupan)} | {vs} | "
                         f"{'✓' if h.model == pilihan else ''} |")
        tulisan_ringkas.append((nama, pilihan, next(h for h in uji if h.model == pilihan).wape, wape_snaive))
    return baris, tulisan_ringkas


def _ringkasan(lama, sedia, pilihan) -> str:
    def banding(nama, a, b, rupiah=False):
        f = _rupiah if rupiah else (lambda x: f"{x:,.0f}".replace(",", "."))
        arah = "lebih baik" if b < a else "lebih buruk" if b > a else "sama"
        return f"{nama}: {f(b)} untuk SEDIA lawan {f(a)} metode lama ({arah})"
    metrik = [banding("hari kosong", lama.hari_kosong, sedia.hari_kosong),
              banding("unit tak terlayani", lama.unit_tak_terlayani, sedia.unit_tak_terlayani),
              banding("obat kedaluwarsa", lama.nilai_kedaluwarsa, sedia.nilai_kedaluwarsa, True),
              banding("rata-rata nilai stok", lama.rata_nilai_stok, sedia.rata_nilai_stok, True)]
    menang = sum(sedia_nilai < lama_nilai for sedia_nilai, lama_nilai in [(sedia.hari_kosong, lama.hari_kosong),
                                    (sedia.unit_tak_terlayani, lama.unit_tak_terlayani),
                                    (sedia.nilai_kedaluwarsa, lama.nilai_kedaluwarsa),
                                    (sedia.rata_nilai_stok, lama.rata_nilai_stok)])
    bukan_snaive = [(w, sn) for _, m, w, sn in pilihan if m != "snaive" and sn is not None]
    model_teks = (f"Dari {len(bukan_snaive)} kelompok yang modelnya bukan snaive, "
                  f"{sum(w < sn for w, sn in bukan_snaive)} lebih tepat dari cara lama (perkiraan musim lalu)."
                  if bukan_snaive else "Tidak ada kelompok yang modelnya mengalahkan cara lama (perkiraan musim lalu).")
    kesimpulan = (f"SEDIA lebih baik pada {menang} dari 4 ukuran" if menang
                  else "SEDIA tidak lebih baik pada satu pun dari 4 ukuran")
    return (f"{model_teks} Pada simulasi {MINGGU_SIMULASI} minggu terakhir, {kesimpulan}. "
            + "Rinciannya: " + "; ".join(metrik) + f". Jumlah pesanan {sedia.jumlah_pesanan} (SEDIA) lawan {lama.jumlah_pesanan} (lama).")


def _naif(seri, kalender):
    """Hasil 'minggu lalu terulang' (ma jendela 1) pada origin yang sama; None bila belum cukup minggu."""
    asal = indeks_origin(seri)
    return _jalankan(seri, kalender, "ma", {"jendela": 1}, asal, []) if len(asal) else None


def _bagian_nyata(log_nyata: Path | None, nama_grup: dict[str, str]) -> list[str]:
    if log_nyata is None:
        return ["## Data nyata", "", "Data nyata tidak tersedia pada saat laporan ini dibuat.", ""]
    kunjungan = pd.read_csv(log_nyata / "kunjungan.csv", usecols=["tanggal", "kode_icd10"])  # teks_asli sengaja tidak dibaca
    tgl = pd.to_datetime(kunjungan["tanggal"])
    kalender = kalender_stdi(tgl.min().year, tgl.max().year + 1)  # +1: kejadian di depan origin terakhir
    seri_semua = mingguan(kunjungan, kalender)
    baris = []
    for kunci, nama in nama_grup.items():
        seri = seri_semua[seri_semua.kelompok == kunci].reset_index(drop=True)
        uji = _uji_semua(seri, kalender)
        if not uji:
            baris.append(f"| {nama} | {BELUM_CUKUP} | — | — | — | — | — |")
            continue
        terpilih = next(h for h in uji if h.model == pilih(uji))
        naif = _naif(seri, kalender)
        rata = next((h for h in uji if h.model == "ma"), None)
        baris.append(f"| {nama} | {terpilih.model} | {_persen(terpilih.wape)} | {_persen(terpilih.wape_4minggu)} | "
                     f"{_persen(terpilih.cakupan)} | {_persen(naif and naif.wape_4minggu)} | {_persen(rata and rata.wape_4minggu)} |")
    minggu = seri_semua.minggu.drop_duplicates()  # satu bingkai untuk jumlah dan rentang, supaya tak bisa berbeda
    return ["## Data nyata", "", PERINGATAN_NYATA, "", BATAS_ATURAN_NYATA.format(minggu=len(minggu)), "",
            f"Data klinik nyata: {len(minggu)} minggu, {minggu.min():%Y-%m-%d} sampai {minggu.max():%Y-%m-%d}.", "",
            "| Kelompok | Model terpilih | WAPE h1–4 | WAPE jumlah 4 minggu | Cakupan 80% | Naif (jumlah 4 minggu) | Rata-rata (jumlah 4 minggu) |",
            "|---|---|---|---|---|---|---|", *baris, "", CATATAN_NAIF, ""]


def tulis(seed: int, weeks: int, out: Path, profil: str = "kampus", log_nyata: Path | None = None) -> None:
    nama_grup, obat_tabel, resep = _tabel_profil(profil)
    synth = generate(seed, weeks, profil=profil)
    seri_semua = mingguan(synth.kunjungan, synth.kalender)
    baris_model, pilihan = _tabel_model(synth, seri_semua, nama_grup)
    faktor = _faktor_sedia(synth, MINGGU_SIMULASI, nama_grup)
    hasil = [simulasi.jalankan(synth, faktor, MINGGU_SIMULASI, z, obat_tabel, resep) for z in Z_PILIHAN]
    lama, sedia = hasil[0]
    sedia_semua = [s for _, s in hasil]
    tgl = pd.to_datetime(synth.kunjungan["tanggal"])
    akhir = tgl.max().date()

    outlier = []
    for kunci, nama in nama_grup.items():
        m = seri_semua[(seri_semua.kelompok == kunci) & seri_semua.outlier].minggu
        outlier.append(f"- {nama}: " + (", ".join(f"{x:%Y-%m-%d}" for x in m) if len(m) else "tidak ada"))

    def baris_kebijakan(h):
        return (f"| {h.nama} | {h.hari_kosong} | {h.unit_tak_terlayani:,.0f} | {_rupiah(h.nilai_kedaluwarsa)} | "
                f"{_rupiah(h.rata_nilai_stok)} | {h.jumlah_pesanan} |").replace(",", ".")

    teks = "\n".join([
        "# Laporan uji ulang SEDIA",
        "",
        f"Data sintetis (profil {profil}, seed {seed}): {tgl.min():%Y-%m-%d} sampai {akhir:%Y-%m-%d}, {weeks} minggu.",
        "",
        "## Ketepatan model per kelompok",
        "",
        *([PERINGATAN_REPLIKA, ""] if profil == "stdi" else []),
        "| Group | Model | WAPE h1–4 | Cakupan 80% | vs snaive | Chosen |",
        "|---|---|---|---|---|---|",
        *baris_model,
        "",
        "`vs snaive` = perubahan relatif WAPE terhadap snaive (negatif = lebih baik); \"—\" bila snaive belum layak (< 56 minggu).",
        "",
        f"## Simulasi kebijakan pesan ({MINGGU_SIMULASI} minggu terakhir)",
        "",
        "| Policy | Stock-out days | Unmet units | Expired Rp | Avg stock Rp | Orders |",
        "|---|---|---|---|---|---|",
        baris_kebijakan(lama),
        *[baris_kebijakan(s) for s in sedia_semua],
        "",
        "Stock-out days dihitung per obat per hari. Model SEDIA untuk simulasi dipilih sekali per kelompok lewat uji ulang "
        "data sampai awal jendela simulasi; faktor dihitung ulang tiap tanggal pesan dari data sebelum tanggal itu.",
        "",
        f"Metode lama: pesan tiap awal bulan sebanyak pemakaian 30 hari terakhir. SEDIA: belanja rutin tiap "
        f"{sedia.jarak_belanja} hari (EOQ multi-barang) sampai isi-sampai, ditambah usulan mendesak bila stok ≤ titik pesan "
        f"(cadangan pengaman per tingkat layanan, kuantil Poisson untuk obat jarang). "
        "Layanan lebih tinggi = hari kosong lebih sedikit, nilai stok lebih besar; ringkasan memakai layanan 95% (bawaan kelas E).",
        "",
        "## Minggu pencilan",
        "",
        *outlier,
        "",
        "## Ringkasan",
        "",
        ("Di data replika (pola yang ditanam sendiri): " if profil == "stdi" else "") + _ringkasan(lama, sedia, pilihan),
        "",
        *_bagian_nyata(log_nyata, nama_grup),
        "---",
        f"Dibuat oleh `tools/backtest/report.py --seed {seed} --weeks {weeks} --profil {profil}"
        f"{' --log-nyata' if log_nyata else ''}` pada {akhir:%Y-%m-%d} (tanggal akhir data).",
        "",
    ])
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(teks, encoding="utf-8")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--seed", type=int, required=True)
    p.add_argument("--weeks", type=int, required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--profil", choices=["kampus", "umum", "stdi"], default="kampus")
    p.add_argument("--log-nyata", type=Path, help="folder keluaran tools/impor/log_pengeluaran.py")
    a = p.parse_args()
    tulis(a.seed, a.weeks, a.out, a.profil, a.log_nyata)


if __name__ == "__main__":
    main()
