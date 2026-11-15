from datetime import date

import numpy as np
import pandas as pd
import pytest

from tools.synth.generate import KOLOM
from tools.synth.kalibrasi import kalibrasi

MULAI = pd.Timestamp("2024-01-01")  # Senin
N_MINGGU = 104
BASE = {"J00": 40, "A09": 10}  # kunjungan per minggu yang ditanam: ispa, diare
PENGALI_LIBUR = 0.25
DISPERSI = 30
MINGGU_WABAH, KALI_WABAH = 60, 6
KALI_LONJAKAN_UJIAN = 30  # lonjakan diare yang menutup seluruh pekan ujian

KALENDER = pd.DataFrame([
    ("Libur A", "libur_akademik", date(2024, 3, 4), date(2024, 4, 14), False, False),
    ("Libur B", "libur_akademik", date(2025, 3, 3), date(2025, 4, 13), False, False),
    ("Ujian singkat", "ujian", date(2024, 9, 2), date(2024, 9, 6), False, False),  # 5 hari: terlalu sedikit untuk pengali sendiri
], columns=KOLOM["kalender"])


def _log(wabah: bool, dispersi: float = DISPERSI, seed: int = 7) -> tuple[pd.DataFrame, pd.DataFrame]:
    rng = np.random.default_rng(seed)
    hari = pd.date_range(MULAI, periods=N_MINGGU * 7)
    libur = np.zeros(len(hari), dtype=bool)
    for baris in KALENDER[KALENDER.kode_jenis == "libur_akademik"].itertuples():
        libur |= (hari >= pd.Timestamp(baris.mulai)) & (hari <= pd.Timestamp(baris.selesai))
    tanggal, kode = [], []
    for icd, base in BASE.items():
        mingguan = np.repeat(rng.gamma(dispersi, 1 / dispersi, N_MINGGU), 7)  # campuran gamma-Poisson = NegBin per minggu
        rata = base / 7 * np.where(libur, PENGALI_LIBUR, 1.0) * mingguan
        if wabah and icd == "A09":
            rata[MINGGU_WABAH * 7:(MINGGU_WABAH + 1) * 7] = base / 7 * KALI_WABAH
        n = rng.poisson(rata)
        tanggal += list(np.repeat(hari, n))
        kode += [icd] * int(n.sum())
    kunjungan = pd.DataFrame({"tanggal": tanggal, "kode_icd10": kode})
    pemakaian = kunjungan.assign(obat="Obat X", jumlah=3)[["tanggal", "obat", "jumlah", "kode_icd10"]]
    return kunjungan, pemakaian


def test_menemukan_nilai_yang_ditanam():
    hasil = kalibrasi(*_log(wabah=False), KALENDER)
    ispa = hasil["kelompok"]["ispa"]
    assert ispa["base_per_minggu"] == pytest.approx(BASE["J00"], rel=0.15)
    # 12 minggu libur ≈ 120 kasus: galat baku pengali ≈ 0,025, jadi toleransi 2 galat baku
    assert ispa["pengali"]["libur_akademik"] == pytest.approx(PENGALI_LIBUR, abs=0.05)
    assert DISPERSI / 2 <= ispa["dispersi_k"] <= DISPERSI * 2
    assert hasil["hari_buka_per_minggu"] == 7
    assert hasil["diagnosa"]["ispa"] == [["J00", 1.0]]
    assert hasil["resep"]["J00"] == [["Obat X", 1.0, 3.0]]
    assert hasil["wabah"] == {"tahun_data": pytest.approx(N_MINGGU * 7 / 365.25, abs=0.01), "episode": []}
    assert set(hasil["kelompok"]) == {"ispa", "diare"}  # kelompok tanpa kasus tidak masuk replika


def test_kejadian_singkat_memakai_pengali_klinik():
    pengali = {kunci: k["pengali"]["ujian"] for kunci, k in kalibrasi(*_log(wabah=False), KALENDER)["kelompok"].items()}
    assert pengali["ispa"] == pengali["diare"]  # < 30 kasus pada 5 hari ujian: keduanya jatuh ke pengali seluruh klinik
    assert 0.5 < pengali["ispa"] < 2 and pengali["ispa"] != 1.0  # benar-benar hasil estimasi, bukan kolom yang terbuang


def test_minggu_wabah_tidak_menggeser_dasar():
    tenang = kalibrasi(*_log(wabah=False), KALENDER)
    ramai = kalibrasi(*_log(wabah=True), KALENDER)
    assert ramai["kelompok"]["diare"]["base_per_minggu"] == pytest.approx(tenang["kelompok"]["diare"]["base_per_minggu"], rel=0.05)
    (episode,) = ramai["wabah"]["episode"]
    assert episode["kelompok"] == "diare" and episode["faktor_mingguan"] == [pytest.approx(KALI_WABAH, rel=0.3)]


def test_minggu_ramai_biasa_bukan_wabah():
    # dispersi selebar data nyata (k ≈ 5), tanpa wabah yang ditanam: ekor sebaran sesekali melewati ambang (itu tidak bisa
    # dibedakan dari wabah satu minggu), tetapi tidak boleh terbaca sebagai wabah rutin: paling banyak separuh dari 6 klinik uji
    episode = [len(kalibrasi(*_log(wabah=False, dispersi=5, seed=seed), KALENDER)["wabah"]["episode"]) for seed in range(6)]
    assert max(episode) <= 1 and sum(episode) <= len(episode) // 2, episode


def test_wabah_tidak_mengecilkan_pengali_klinik():
    # kelompok kecil memakai pengali seluruh klinik; lonjakan ispa di minggu biasa tidak boleh menggesernya
    def log_dengan_lonjakan_ispa(kali):
        kunjungan, pemakaian = _log(wabah=False)
        ispa = kunjungan[(kunjungan.kode_icd10 == "J00") & kunjungan.tanggal.between("2024-06-03", "2024-08-11")]
        tambahan = pd.concat([ispa] * (kali - 1)) if kali > 1 else ispa.iloc[:0]
        return pd.concat([kunjungan, tambahan]), pd.concat([pemakaian, tambahan.assign(obat="Obat X", jumlah=3)])
    tenang = kalibrasi(*log_dengan_lonjakan_ispa(1), KALENDER)["kelompok"]["diare"]["pengali"]["ujian"]
    ramai = kalibrasi(*log_dengan_lonjakan_ispa(5), KALENDER)["kelompok"]["diare"]["pengali"]["ujian"]
    assert ramai == pytest.approx(tenang, rel=0.1)


def test_sel_kecil_tidak_diterbitkan():
    kunjungan, pemakaian = _log(wabah=False)
    jarang = pd.DataFrame({"tanggal": pd.to_datetime(["2024-05-06", "2024-05-07", "2024-05-08"]), "kode_icd10": "J45.9"})  # 3 kunjungan asma
    langka = kunjungan[kunjungan.kode_icd10 == "A09"].head(4).assign(obat="Obat Langka", jumlah=1)[["tanggal", "obat", "jumlah", "kode_icd10"]]
    hasil = kalibrasi(pd.concat([kunjungan, jarang]), pd.concat([pemakaian, jarang.assign(obat="Obat X", jumlah=3), langka]), KALENDER)
    assert "J45.9" not in [kode for kode, _ in hasil["diagnosa"]["ispa"]] and "J45.9" not in hasil["resep"]
    assert "Obat Langka" not in [obat for obat, _, _ in hasil["resep"]["A09"]]


def test_lonjakan_satu_kelompok_tidak_menaikkan_pengali_klinik():
    # probe reviewer (Q67): ujian 0,86 ditanam di semua kelompok; lonjakan diare menutupi seluruh 5 hari ujian
    rng = np.random.default_rng(3)
    hari = pd.date_range(MULAI, periods=N_MINGGU * 7)
    ujian = (hari >= "2024-09-02") & (hari <= "2024-09-06")
    libur = ((hari >= "2024-03-04") & (hari <= "2024-04-14")) | ((hari >= "2025-03-03") & (hari <= "2025-04-13"))
    pengali_ujian = 0.86
    tanggal, kode = [], []
    for icd, base in BASE.items():
        rata = base / 7 * np.where(libur, PENGALI_LIBUR, 1.0) * np.where(ujian, pengali_ujian, 1.0)
        if icd == "A09":
            rata = np.where((hari >= "2024-09-02") & (hari <= "2024-09-08"), base / 7 * KALI_LONJAKAN_UJIAN, rata)
        n = rng.poisson(rata * np.repeat(rng.gamma(DISPERSI, 1 / DISPERSI, N_MINGGU), 7))
        tanggal += list(np.repeat(hari, n))
        kode += [icd] * int(n.sum())
    kunjungan = pd.DataFrame({"tanggal": tanggal, "kode_icd10": kode})
    pemakaian = kunjungan.assign(obat="Obat X", jumlah=3)[["tanggal", "obat", "jumlah", "kode_icd10"]]
    pengali = kalibrasi(kunjungan, pemakaian, KALENDER)["kelompok"]["diare"]["pengali"]["ujian"]
    assert pengali == pytest.approx(pengali_ujian, abs=0.2)  # sebelum perbaikan: 2,0
