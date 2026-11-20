// Fixtures transcribed verbatim from docs/mockup/sedia-mockup.html (DATA section).
// harian = kebutuhan nyata per hari; b = [no_batch, ed_days, qty].
type Pemasok = { nama: string; jenis: string; lama: number; pemenuhan: number };
type ObatMock = { id: string; nama: string; isi: string; kelas: string; sat: string; harga: number; harian: number; klp: string; pemasok: string; b: [string, number, number][]; tak?: number; gol?: string };
export const PEMASOK: Record<string, Pemasok> = {
  mitra:{nama:'PBF Mitra Sehat',jenis:'PBF',lama:3,pemenuhan:96},
  anugrah:{nama:'PBF Anugrah Farma',jenis:'PBF',lama:5,pemenuhan:88},
  kimia:{nama:'PBF Kimia Raya',jenis:'PBF',lama:7,pemenuhan:92},
  sejahtera:{nama:'Apotek Sejahtera',jenis:'Apotek rekanan',lama:0,pemenuhan:100}
};

export const OBAT: ObatMock[] = [
 {id:'amx',nama:'Amoksisilin 500 mg',isi:'Amoksisilin 500 mg · kapsul',kelas:'Antibiotik penisilin',sat:'kapsul',harga:650,harian:28,klp:'ispa',pemasok:'anugrah',b:[['AMX2409',210,10]],tak:14},
 {id:'amxm',nama:'Amoxsan 500 mg',isi:'Amoksisilin 500 mg · kapsul',kelas:'Antibiotik penisilin',sat:'kapsul',harga:2100,harian:2,klp:'ispa',pemasok:'mitra',b:[['AXS2503',380,120]]},
 {id:'cfd',nama:'Sefadroksil 500 mg',isi:'Sefadroksil 500 mg · kapsul',kelas:'Antibiotik sefalosporin',sat:'kapsul',harga:1800,harian:3,klp:'ispa',pemasok:'mitra',b:[['CFD2412',400,200]]},
 {id:'pct',nama:'Parasetamol 500 mg',isi:'Parasetamol 500 mg · tablet',kelas:'Analgesik',sat:'tablet',harga:150,harian:45,klp:'nyeri',pemasok:'mitra',b:[['PCT2408',95,900],['PCT2502',300,1500]]},
 {id:'amb',nama:'Ambroksol 30 mg',isi:'Ambroksol 30 mg · tablet',kelas:'Mukolitik',sat:'tablet',harga:250,harian:20,klp:'ispa',pemasok:'anugrah',b:[['AMB2501',330,300]]},
 {id:'ctz',nama:'Setirizin 10 mg',isi:'Setirizin 10 mg · tablet',kelas:'Antihistamin',sat:'tablet',harga:300,harian:8,klp:'ispa',pemasok:'mitra',b:[['CTZ2502',420,400]]},
 {id:'dmp',nama:'Dekstrometorfan 15 mg',isi:'Dekstrometorfan 15 mg · tablet',kelas:'Antitusif',sat:'tablet',harga:180,harian:6,klp:'ispa',pemasok:'kimia',b:[['DMP2411',260,120]],gol:'OOT'},
 {id:'ctm',nama:'Klorfeniramin (CTM) 4 mg',isi:'Klorfeniramin 4 mg · tablet',kelas:'Antihistamin',sat:'tablet',harga:60,harian:7,klp:'ispa',pemasok:'mitra',b:[['CTM2501',510,900]]},
 {id:'ant',nama:'Antasida doen',isi:'Al(OH)3 + Mg(OH)2 · tablet kunyah',kelas:'Antasida',sat:'tablet',harga:120,harian:15,klp:'lambung',pemasok:'mitra',b:[['ANT2412',300,500]]},
 {id:'ome',nama:'Omeprazol 20 mg',isi:'Omeprazol 20 mg · kapsul',kelas:'Penghambat pompa proton',sat:'kapsul',harga:600,harian:10,klp:'lambung',pemasok:'kimia',b:[['OME2410',280,90]]},
 {id:'lan',nama:'Lansoprazol 30 mg',isi:'Lansoprazol 30 mg · kapsul',kelas:'Penghambat pompa proton',sat:'kapsul',harga:1200,harian:1,klp:'lambung',pemasok:'kimia',b:[['LAN2402',50,300]]},
 {id:'ora',nama:'Oralit',isi:'Oralit · sachet',kelas:'Rehidrasi',sat:'sachet',harga:900,harian:6,klp:'diare',pemasok:'anugrah',b:[['ORA2412',400,150]]},
 {id:'znc',nama:'Zinc 20 mg',isi:'Zinc 20 mg · tablet dispersibel',kelas:'Suplemen diare',sat:'tablet',harga:450,harian:5,klp:'diare',pemasok:'anugrah',b:[['ZNC2501',360,200]]},
 {id:'ibu',nama:'Ibuprofen 400 mg',isi:'Ibuprofen 400 mg · tablet',kelas:'Antiinflamasi',sat:'tablet',harga:280,harian:18,klp:'nyeri',pemasok:'mitra',b:[['IBU2501',420,600]]},
 {id:'mef',nama:'Asam mefenamat 500 mg',isi:'Asam mefenamat 500 mg · tablet',kelas:'Antiinflamasi',sat:'tablet',harga:300,harian:10,klp:'nyeri',pemasok:'mitra',b:[['MEF2405',25,100],['MEF2502',330,80]]},
 {id:'dex',nama:'Deksametason 0,5 mg',isi:'Deksametason 0,5 mg · tablet',kelas:'Kortikosteroid',sat:'tablet',harga:80,harian:6,klp:'nyeri',pemasok:'mitra',b:[['DEX2405',60,1000]]},
 {id:'vtc',nama:'Vitamin C 50 mg',isi:'Asam askorbat 50 mg · tablet',kelas:'Vitamin',sat:'tablet',harga:100,harian:12,klp:'nyeri',pemasok:'anugrah',b:[['VTC2406',40,1500]]},
 {id:'mik',nama:'Mikonazol krim 2%',isi:'Mikonazol 2% · krim tube',kelas:'Antijamur topikal',sat:'tube',harga:8500,harian:0.6,klp:'kulit',pemasok:'kimia',b:[['MIK2501',500,12]]},
 {id:'per',nama:'Permetrin krim 5%',isi:'Permetrin 5% · krim tube',kelas:'Antiskabies',sat:'tube',harga:18000,harian:0.4,klp:'kulit',pemasok:'kimia',b:[['PER2412',320,4]]},
 {id:'gen',nama:'Gentamisin salep mata',isi:'Gentamisin 0,3% · salep mata',kelas:'Antibiotik mata',sat:'tube',harga:12000,harian:0.3,klp:'kulit',pemasok:'kimia',b:[['GEN2501',400,3]]},
 {id:'sal',nama:'Salbutamol 2 mg',isi:'Salbutamol 2 mg · tablet',kelas:'Bronkodilator',sat:'tablet',harga:200,harian:4,klp:'ispa',pemasok:'anugrah',b:[['SAL2501',380,250]]},
 {id:'met',nama:'Metformin 500 mg',isi:'Metformin 500 mg · tablet',kelas:'Antidiabetes',sat:'tablet',harga:450,harian:9,klp:'kronis',pemasok:'kimia',b:[['MET2412',300,320]]},
 {id:'aml',nama:'Amlodipin 5 mg',isi:'Amlodipin 5 mg · tablet',kelas:'Antihipertensi',sat:'tablet',harga:350,harian:8,klp:'kronis',pemasok:'kimia',b:[['AML2501',420,260]]}
];

export const GOLOBAT: Record<string, string> = {pct:'bebas',ant:'bebas',ora:'bebas',vtc:'bebas',ctm:'bebas_terbatas',amb:'bebas_terbatas',ctz:'bebas_terbatas',dmp:'bebas_terbatas',znc:'bebas_terbatas',mik:'bebas_terbatas'};

import type { IzinPaket } from "../../server/auth/izin";

type PaketBawaan = { nama: string; halaman: string[]; menuHp: string[]; izin: IzinPaket };
/** Tiga peran bawaan (04-fitur-tambahan.md §1; Pimpinan menyusul): hak tetap. Halaman yang terlihat = `halaman`; `izin` hanya untuk API stok/perkiraan. */
export const PAKET_BAWAAN: Record<string, PaketBawaan> = {
  perawat: {
    nama: "Perawat",
    halaman: ["beranda", "pemeriksaan", "mahasiswi", "stok", "belanja", "biaya", "perkiraan", "laporan", "katalog", "aktivitas", "pengaturan", "antrean-tv", "kios"],
    menuHp: ["beranda", "pemeriksaan", "stok", "belanja"],
    izin: { pasien: "kerjakan", pemeriksaan: "kerjakan", stok: "kerjakan", opname: "kerjakan", pesanan: "kerjakan", terima: "kerjakan", laporan: "lihat" },
  },
  keuangan: {
    nama: "Keuangan",
    halaman: ["beranda", "stok", "belanja", "anggaran", "biaya", "perkiraan", "laporan", "katalog", "aktivitas", "pengaturan"],
    menuHp: ["beranda", "belanja", "anggaran", "laporan"],
    izin: { stok: "lihat", pesanan: "lihat", laporan: "lihat", persetujuan_pesanan: "setujui", selisih_stok: "setujui" },
  },
  // Hak paling sempit yang masih cukup: tidak ada data kesehatan, stok kerja, pengaturan, atau pengelolaan pengguna. Ditulis eksplisit dan dijaga tes.
  pimpinan: {
    nama: "Pimpinan",
    halaman: ["beranda", "belanja", "anggaran", "laporan", "aktivitas"],
    menuHp: ["beranda", "belanja", "anggaran", "laporan"],
    izin: { persetujuan_pimpinan: "setujui", laporan: "lihat" },
  },
};

export const PENGGUNA_CONTOH = [
  { username: "laila", nama: "Ns. Laila Rahmawati, S.Kep.", namaPendek: "Ns. Laila", jabatan: "Perawat UKK", paket: "perawat", lihatRupiah: false },
  { username: "wisnu", nama: "Wisnu Jatmiko, S.E., M.M.", namaPendek: "Pak Wisnu", jabatan: "Keuangan kampus", paket: "keuangan", lihatRupiah: true },
];

// KELOMPOK names from the mockup; flat ICD-10 prefixes (startsWith) equal to ATURAN_BAWAAN ranges in worker/sedia_worker/kelompok.py. Order = priority.
export const KELOMPOK: Record<string, { nama: string; prefixes: string[] }> = {
  ispa: { nama: "Batuk pilek (ISPA)", prefixes: ["J00", "J01", "J02", "J03", "J04", "J05", "J06", "J09", "J10", "J11", "J20", "J21", "J22", "J30", "J45", "R05"] },
  lambung: { nama: "Lambung", prefixes: ["K21", "K25", "K26", "K27", "K28", "K29", "K30", "K31", "R10", "R11"] },
  diare: { nama: "Diare", prefixes: ["A0", "K52", "R19.7"] },
  kulit: { nama: "Kulit", prefixes: ["B00", "B01", "B02", "B35", "B36", "B37", "B85", "B86", "L"] },
  nyeri: { nama: "Nyeri & demam", prefixes: ["R50", "R51", "R52", "R53", "R42", "M25", "M54", "M79", "G43", "G44"] },
  anemia_haid: { nama: "Anemia & haid", prefixes: ["D5", "D60", "D61", "D62", "D63", "D64", "N91", "N92", "N93", "N94"] },
  luka: { nama: "Luka & cedera", prefixes: ["S", "T0", "T10", "T11", "T12", "T13", "T14", "T30", "Z48"] },
  gigi: { nama: "Gigi & mulut", prefixes: ["K0", "K10", "K11", "K12", "K13", "K14"] },
  kronis: { nama: "Penyakit kronis", prefixes: ["E10", "E11", "E12", "E13", "E14", "E78", "E79", "I10", "I11", "I12", "I13", "I14", "I15", "Z76.0"] },
};

