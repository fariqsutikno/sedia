import numpy as np
import pandas as pd
import pytest

from sedia_worker import model
from sedia_worker.agregasi import mingguan
from sedia_worker.backtest import pilih, uji_ulang
from sedia_worker.faktor import bulan_data, hitung_faktor, tahap
from tools.synth.generate import GRUP, generate


def _seri(nilai):
    return pd.DataFrame({"minggu": pd.date_range("2025-01-06", periods=len(nilai), freq="W-MON"),
                         "jumlah": pd.array(nilai, dtype="Int64")})


# base_12 = 10 * 4 = 40
SERI = _seri([10] * 20)
NAMA = "Batuk pilek (ISPA)"


def test_templat():
    assert hitung_faktor(NAMA, "glm", SERI, np.full(4, 12.5), {"musim_hujan": .2}) == (
        1.25, "Kasus batuk pilek diperkirakan naik 25% (musim hujan)")
    f, alasan = hitung_faktor(NAMA, "glm", SERI, np.full(4, 8.0), {"musim_hujan": .2, "ujian": -.3, "lokal": -.1})
    assert f == pytest.approx(0.8) and alasan == "Kasus batuk pilek diperkirakan turun 20% (ujian)"
    assert hitung_faktor(NAMA, "glm", SERI, np.full(4, 10.3), {})[1] == "Kasus batuk pilek stabil"
    assert hitung_faktor(NAMA, "glm", SERI, np.full(4, 20.0), {})[0] == 1.5
    assert hitung_faktor(NAMA, "glm", SERI, np.full(4, 1.0), {})[0] == 0.5
    assert hitung_faktor(NAMA, "glm", SERI, np.full(4, 12.5), {})[1] == "Kasus batuk pilek diperkirakan naik 25%"


def test_seri_kosong_atau_semua_na():
    sedikit = (1.0, "Kasus kulit terlalu sedikit untuk diperkirakan")
    assert hitung_faktor("Kulit", "glm", _seri([]), np.full(4, 5.0), {}) == sedikit
    assert hitung_faktor("Kulit", "glm", _seri([pd.NA] * 5), np.full(4, 5.0), {}) == sedikit
    assert hitung_faktor("Kulit", "glm", _seri([2] * 3 + [0] * 12), np.full(4, 5.0), {})[1] == sedikit[1]


def test_kelompok_sedikit():
    assert hitung_faktor("Kulit", "glm", _seri([1] * 20), np.full(4, 9.0), {}) == (
        1.0, "Kasus kulit terlalu sedikit untuk diperkirakan")


def test_rata_rata_bergerak_tanpa_faktor():
    # Ramalan MA hanyalah rata-rata pendek; dibagi rata-rata 12 minggu lalu dikalikan rata-rata 90 hari,
    # ia menghitung tren dua kali (simulasi: +12 hari kosong ISPA saat mahasiswi kembali dari libur).
    assert hitung_faktor(NAMA, "ma", SERI, np.full(4, 6.0), {}) == (1.0, "Kasus batuk pilek mengikuti rata-rata pemakaian")


def test_tahap_batas():
    assert tahap(2.9) == "Stok minimum"
    assert tahap(3) == "Rata-rata pemakaian"
    assert tahap(11.99) == "Rata-rata pemakaian"
    assert tahap(12) == "Perkiraan SEDIA"


def test_bulan_data():
    seri = pd.concat([_seri([1] * 5), _seri([1] * 3)])
    assert bulan_data(seri) == pytest.approx((4 * 7 + 7) / 30.44)


def test_ispa_november():
    s = generate(42, 156)
    m = mingguan(s.kunjungan, s.kalender)
    seri = m[m.kelompok == "ispa"].sort_values("minggu").reset_index(drop=True)
    assert seri.minggu.max() == pd.Timestamp("2026-10-26")
    hasil = [h for k in model.MODEL if (h := uji_ulang(seri, s.kalender, k))]
    menang = next(h for h in hasil if h.model == pilih(hasil))
    ramalan = model.ramal(menang.model, seri, s.kalender, 4, menang.params)
    kontribusi = model.kontribusi_kejadian(menang.model, seri, s.kalender)
    faktor, alasan = hitung_faktor(GRUP["ispa"]["nama"], menang.model, seri, ramalan, kontribusi)
    info = {h.model: round(h.wape, 3) for h in hasil}
    assert 1.15 <= faktor <= 1.35, (info, menang.model, faktor, alasan)
    assert "naik" in alasan and "musim hujan" in alasan, (info, menang.model, alasan)
