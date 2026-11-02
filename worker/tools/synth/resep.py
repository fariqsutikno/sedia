"""Template resep per diagnosis (spec §14.9). Nama obat mengikuti OBAT di web/src/db/seed/data.ts."""

# kunci kelompok -> [(kode ICD-10, bobot, [(obat, jumlah per kunjungan)])]
RESEP = {
    "ispa": [
        ("J06.9", 0.50, [("Parasetamol 500 mg", 10), ("Ambroksol 30 mg", 10), ("Setirizin 10 mg", 5)]),
        ("J00", 0.20, [("Klorfeniramin (CTM) 4 mg", 10), ("Parasetamol 500 mg", 10)]),
        ("J02.9", 0.15, [("Amoksisilin 500 mg", 15), ("Parasetamol 500 mg", 10)]),
        ("J20.9", 0.10, [("Ambroksol 30 mg", 10), ("Salbutamol 2 mg", 10), ("Amoksisilin 500 mg", 15)]),
        ("R05", 0.05, [("Dekstrometorfan 15 mg", 10)]),
    ],
    "lambung": [
        ("K30", 0.60, [("Antasida doen", 10), ("Omeprazol 20 mg", 7)]),
        ("K29.7", 0.25, [("Omeprazol 20 mg", 7), ("Antasida doen", 10)]),
        ("R10.1", 0.15, [("Antasida doen", 10), ("Lansoprazol 30 mg", 7)]),
    ],
    "diare": [
        ("A09", 0.70, [("Oralit", 5), ("Zinc 20 mg", 10)]),
        ("A08.4", 0.30, [("Oralit", 3), ("Zinc 20 mg", 10)]),
    ],
    "kulit": [
        ("B35.3", 0.35, [("Mikonazol krim 2%", 1)]),
        ("B86", 0.25, [("Permetrin krim 5%", 1)]),
        ("L30.9", 0.25, [("Setirizin 10 mg", 5), ("Mikonazol krim 2%", 1)]),
        ("L08.9", 0.15, [("Gentamisin salep mata", 1)]),
    ],
    "nyeri": [
        ("R50.9", 0.40, [("Parasetamol 500 mg", 10)]),
        ("M54.5", 0.25, [("Ibuprofen 400 mg", 10)]),
        ("R51", 0.20, [("Asam mefenamat 500 mg", 10), ("Parasetamol 500 mg", 5)]),
        ("M79.1", 0.15, [("Ibuprofen 400 mg", 10), ("Vitamin C 50 mg", 10)]),
    ],
    "kronis": [
        ("E11.9", 0.45, [("Metformin 500 mg", 60)]),
        ("I10", 0.55, [("Amlodipin 5 mg", 30)]),
    ],
}

# obat -> (harga beli per satuan, pemasok); harga beli ~ 70% harga jual di data.ts
OBAT = {
    "Amoksisilin 500 mg": (455, "anugrah"), "Sefadroksil 500 mg": (1260, "mitra"),
    "Parasetamol 500 mg": (105, "mitra"), "Ambroksol 30 mg": (175, "anugrah"),
    "Setirizin 10 mg": (210, "mitra"), "Dekstrometorfan 15 mg": (125, "kimia"),
    "Klorfeniramin (CTM) 4 mg": (40, "mitra"), "Antasida doen": (85, "mitra"),
    "Omeprazol 20 mg": (420, "kimia"), "Lansoprazol 30 mg": (840, "kimia"),
    "Oralit": (630, "anugrah"), "Zinc 20 mg": (315, "anugrah"),
    "Ibuprofen 400 mg": (195, "mitra"), "Asam mefenamat 500 mg": (210, "mitra"),
    "Vitamin C 50 mg": (70, "anugrah"), "Mikonazol krim 2%": (5950, "kimia"),
    "Permetrin krim 5%": (12600, "kimia"), "Gentamisin salep mata": (8400, "kimia"),
    "Salbutamol 2 mg": (140, "anugrah"), "Metformin 500 mg": (315, "kimia"),
    "Amlodipin 5 mg": (245, "kimia"),
}

# hari tunggu pemasok (spec §14.9: 3/5/7 hari)
LEAD_HARI = {"anugrah": 3, "mitra": 5, "kimia": 7}
