"""Nama di layar prototipe (docs/prd-ukk/halaman/perkiraan.md): lima cara, lima penyakit, mode Dasar/AI (§11)."""
import math

# Satu sumber pemetaan kode model worker → nama awam cara di layar.
CARA_LAYAR = {"snaive": "Cara lama", "ma": "Rata-rata", "hw": "Pola musiman", "glm": "Ikut kalender", "gbq": "Belajar banyak faktor"}
# naive = ma jendela 1 (model.MODEL), jadi ikut "Rata-rata". Hanya dua cara ini yang disebut Dasar.
MODEL_DASAR = ("snaive", "ma")
# Delapan kelompok diramal; layar hanya menampilkan lima. Kelompok lain tidak muncul di layar (Q68, diputuskan Fariq).
KELOMPOK_LAYAR = {"Batuk pilek (ISPA)": "Batuk pilek", "Nyeri & demam": "Demam & nyeri", "Lambung": "Maag",
                  "Diare": "Diare", "Kulit": "Gatal kulit"}
MODE_DASAR, MODE_AI = "Dasar", "AI"


def mode_perkiraan(kode_model: str, n_minggu: int, wape: float | None = None, wape_dasar: float | None = None) -> dict:
    """{cara, mode, alasan}; WAPE pecahan (0,39 = 39%). Kalimat alasan = popover PRD §11."""
    cara = CARA_LAYAR[kode_model]
    if kode_model in MODEL_DASAR:
        alasan = (f"Data baru {n_minggu} minggu. Untuk kelompok ini, perkiraan AI belum terbukti lebih tepat daripada "
                  "rata-rata, jadi SEDIA memakai rata-rata dulu. AI aktif otomatis begitu terbukti lebih tepat.")
        return dict(cara=cara, mode=MODE_DASAR, alasan=alasan)
    alasan = "Terbukti lebih tepat dari cara dasar"
    if wape is not None and wape_dasar is not None and math.isfinite(wape) and math.isfinite(wape_dasar):
        alasan += f" (galat {round(wape * 100)}% vs {round(wape_dasar * 100)}%)"
    return dict(cara=cara, mode=MODE_AI, alasan=alasan + ".")
