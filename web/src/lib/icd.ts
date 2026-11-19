// Daftar BANTU ICD-10 untuk form Penyakit (katalog.md §3, §5.1). BUKAN ICD lengkap (±14.000 kode): hanya penyakit umum di UKK
// pesantren/asrama. Kode mengikuti ICD-10 WHO 2019 dan sudah dicek satu per satu; nama sehari-hari dan kata keluhan adalah
// bahasa awam. Yang tidak ada di sini dicari perawat di ICD-10 WHO lalu diketik manual. Tanpa akses data.

/** [kode, nama medis, nama sehari-hari, kata keluhan yang biasa diucapkan] */
type BarisIcd = readonly [kode: string, medis: string, nama: string, kata: string];
export type SaranIcd = { kode: string; medis: string; nama: string; kata: string };

const DAFTAR_ICD: readonly BarisIcd[] = [
  // Infeksi umum
  ["A01.0", "Demam tifoid", "Tifus", "demam sore mual lidah kotor"], ["A09", "Gastroenteritis dan kolitis infeksi", "Diare", "diare mencret mules"],
  ["A15.9", "Tuberkulosis pernapasan", "TBC paru", "batuk lama keringat malam"], ["A16.9", "Tuberkulosis pernapasan tanpa konfirmasi", "Batuk lama (suspek TBC)", "batuk lama berdahak"],
  ["A90", "Demam dengue", "Demam dengue", "demam tinggi nyeri sendi bintik merah"], ["A91", "Demam berdarah dengue", "Demam berdarah (DBD)", "demam tinggi bintik merah mimisan"],
  ["B01.9", "Varisela tanpa komplikasi", "Cacar air", "bintil berair gatal demam"], ["B02.9", "Herpes zoster tanpa komplikasi", "Cacar ular", "bintil nyeri panas sebelah badan"],
  ["B05.9", "Campak tanpa komplikasi", "Campak", "demam bintik merah batuk mata merah"], ["B06.9", "Rubela tanpa komplikasi", "Campak Jerman", "ruam demam ringan"],
  ["B07", "Veruka virus", "Kutil", "kutil benjolan kasar"], ["B08.1", "Moluskum kontagiosum", "Moluskum", "benjolan kecil kulit kenyal"],
  ["B15.9", "Hepatitis A tanpa koma hepatik", "Hepatitis A", "kuning mata mual lemas urine pekat"], ["B26.9", "Parotitis epidemika tanpa komplikasi", "Gondongan", "pipi bengkak demam nyeri menelan"],
  ["B30.9", "Konjungtivitis virus", "Sakit mata menular", "mata merah belekan berair"], ["B34.9", "Infeksi virus", "Infeksi virus", "demam lemas pegal"],
  ["B35.0", "Tinea barbae dan tinea kapitis", "Kurap kulit kepala", "kepala gatal bercak rontok"], ["B35.2", "Tinea manuum", "Kurap tangan", "tangan gatal bersisik"],
  ["B35.3", "Tinea pedis", "Kutu air", "sela jari kaki gatal terkelupas"], ["B35.4", "Tinea korporis", "Kurap", "gatal lingkaran merah"],
  ["B36.0", "Pitiriasis versikolor", "Panu", "bercak putih gatal berkeringat"], ["B37.3", "Kandidiasis vulva dan vagina", "Keputihan jamur", "keputihan gatal kemaluan"],
  ["B37.9", "Kandidiasis", "Infeksi jamur", "jamur gatal putih"], ["B54", "Malaria", "Malaria", "demam menggigil berkeringat"],
  ["B85.0", "Pedikulosis kapitis", "Kutu rambut", "kutu rambut gatal kepala"], ["B86", "Skabies", "Gudik", "gatal malam sela jari"],
  // Pernapasan
  ["J00", "Nasofaringitis akut", "Pilek", "pilek hidung meler bersin"], ["J01.9", "Sinusitis akut", "Radang sinus", "hidung tersumbat nyeri pipi dahi"],
  ["J02.9", "Faringitis akut", "Radang tenggorokan", "tenggorokan sakit menelan"], ["J03.9", "Tonsilitis akut", "Radang amandel", "amandel bengkak sakit menelan demam"],
  ["J04.0", "Laringitis akut", "Suara serak", "suara serak hilang tenggorokan"], ["J06.9", "Infeksi saluran napas atas akut (ISPA)", "Batuk pilek", "batuk pilek flu tenggorokan"],
  ["J10.1", "Influenza virus teridentifikasi", "Flu", "flu demam pegal pilek"], ["J11.1", "Influenza virus tidak teridentifikasi", "Flu berat", "flu demam pegal batuk"],
  ["J18.9", "Pneumonia", "Radang paru", "sesak demam batuk berdahak"], ["J20.9", "Bronkitis akut", "Batuk berdahak", "batuk dahak sesak ringan"],
  ["J22", "Infeksi saluran napas bawah akut", "Infeksi napas bawah", "batuk dahak sesak"], ["J30.4", "Rinitis alergi", "Pilek alergi", "bersin pagi hidung gatal meler"],
  ["J31.0", "Rinitis kronis", "Pilek menahun", "pilek lama hidung buntu"], ["J32.9", "Sinusitis kronis", "Sinusitis menahun", "hidung buntu pilek lama nyeri wajah"],
  ["J35.0", "Tonsilitis kronis", "Amandel kambuhan", "amandel bengkak sering kambuh"], ["J45.9", "Asma", "Asma", "sesak napas mengi"],
  ["R04.0", "Epistaksis", "Mimisan", "mimisan hidung berdarah"], ["R04.2", "Hemoptisis", "Batuk darah", "batuk berdarah"],
  ["R05", "Batuk", "Batuk", "batuk"], ["R06.0", "Dispnea", "Sesak napas", "sesak napas susah bernapas"],
  ["R06.2", "Mengi", "Napas bunyi", "napas bunyi ngik mengi"], ["R06.7", "Bersin", "Bersin-bersin", "bersin"],
  ["R07.0", "Nyeri tenggorokan", "Sakit tenggorokan", "tenggorokan sakit perih"],
  // Pencernaan dan gigi
  ["K02.9", "Karies gigi", "Gigi berlubang", "gigi berlubang ngilu"], ["K04.0", "Pulpitis", "Sakit gigi berdenyut", "gigi berdenyut nyeri malam"],
  ["K05.1", "Gingivitis kronis", "Gusi radang", "gusi bengkak berdarah"], ["K12.0", "Stomatitis aftosa rekuren", "Sariawan", "sariawan mulut perih"],
  ["K21.9", "Penyakit refluks gastroesofagus", "Asam lambung naik", "asam lambung dada panas perih ulu hati"], ["K25.9", "Tukak lambung", "Luka lambung", "perih ulu hati muntah"],
  ["K29.7", "Gastritis", "Radang lambung", "lambung perih muntah"], ["K30", "Dispepsia", "Maag", "maag perih ulu hati kembung"],
  ["K35.8", "Apendisitis akut", "Usus buntu", "nyeri perut kanan bawah mual demam"], ["K52.9", "Gastroenteritis dan kolitis non-infeksi", "Mencret", "perut mules mencret"],
  ["K59.0", "Konstipasi", "Sembelit", "susah bab"], ["K59.1", "Diare fungsional", "Diare saat cemas", "mencret gugup perut mulas"],
  ["K64.9", "Hemoroid", "Wasir", "wasir ambeien bab berdarah"], ["R10.1", "Nyeri perut atas", "Nyeri ulu hati", "nyeri perut atas ulu hati"],
  ["R10.2", "Nyeri panggul dan perineum", "Nyeri bawah perut", "nyeri bawah perut"], ["R10.4", "Nyeri perut", "Sakit perut", "sakit perut mules"],
  ["R11", "Mual dan muntah", "Mual muntah", "mual muntah"], ["R12", "Nyeri ulu hati (heartburn)", "Dada panas", "dada panas ulu hati"],
  ["R13", "Disfagia", "Susah menelan", "susah menelan tersangkut"], ["R14", "Kembung", "Kembung", "perut kembung begah"],
  ["R19.7", "Diare", "Diare", "diare mencret"],
  // Kepala, saraf, jiwa
  ["F32.9", "Episode depresif", "Murung", "sedih murung tidak semangat"], ["F41.0", "Gangguan panik", "Panik", "panik jantung berdebar sesak takut"],
  ["F41.9", "Gangguan ansietas", "Cemas", "cemas gelisah khawatir"], ["F43.0", "Reaksi stres akut", "Stres mendadak", "stres kaget gemetar"],
  ["F43.2", "Gangguan penyesuaian", "Sulit menyesuaikan diri", "rindu rumah sedih tidak betah"], ["F51.0", "Insomnia nonorganik", "Susah tidur karena pikiran", "susah tidur pikiran"],
  ["G40.9", "Epilepsi", "Ayan", "kejang kaku pingsan"], ["G43.9", "Migrain", "Migrain", "sakit kepala sebelah mual silau"],
  ["G44.2", "Nyeri kepala tegang", "Sakit kepala tegang", "kepala tegang tengkuk berat"], ["G47.0", "Insomnia", "Susah tidur", "susah tidur begadang"],
  ["H81.1", "Vertigo posisional jinak", "Pusing saat ganti posisi", "pusing berputar berubah posisi"], ["R42", "Pusing dan rasa melayang", "Pusing", "pusing berputar melayang"],
  ["R51", "Sefalgia", "Sakit kepala", "pusing sakit kepala"], ["R55", "Sinkop dan kolaps", "Pingsan", "pingsan pusing gelap"],
  ["R56.0", "Kejang demam", "Step", "kejang demam"], ["R20.2", "Parestesia kulit", "Kesemutan", "kesemutan baal"],
  ["R25.2", "Kram dan spasme", "Kram", "kram otot kejang"], ["R45.0", "Gugup", "Gugup", "gugup gemetar"],
  ["R45.1", "Gelisah dan agitasi", "Gelisah", "gelisah tidak tenang"], ["Z73.3", "Stres", "Stres", "stres tertekan banyak pikiran"],
  // Gejala umum
  ["R00.2", "Palpitasi", "Jantung berdebar", "jantung berdebar"], ["R03.0", "Tekanan darah tinggi sesaat", "Tensi tinggi sesaat", "tensi tinggi pusing"],
  ["R07.4", "Nyeri dada", "Nyeri dada", "nyeri dada"], ["R21", "Ruam kulit", "Ruam", "ruam merah bintik"],
  ["R23.1", "Pucat", "Pucat", "pucat lemas"], ["R30.0", "Disuria", "Nyeri kencing", "perih kencing anyang"],
  ["R35", "Poliuria", "Sering kencing", "sering kencing banyak"], ["R50.9", "Demam", "Demam", "demam panas meriang"],
  ["R52.9", "Nyeri", "Nyeri", "nyeri sakit"], ["R53", "Malaise dan kelelahan", "Lemas", "lemas lelah letih"],
  ["R58", "Perdarahan", "Perdarahan", "berdarah darah keluar"], ["R59.0", "Pembesaran kelenjar getah bening", "Benjolan di leher", "benjolan leher bengkak kelenjar"],
  ["R60.0", "Edema lokal", "Bengkak", "bengkak"], ["R61", "Hiperhidrosis", "Keringat berlebih", "keringat dingin berlebih"],
  ["R63.0", "Anoreksia", "Tidak nafsu makan", "tidak nafsu makan"], ["R63.4", "Penurunan berat badan", "Berat badan turun", "berat badan turun kurus"],
  ["R63.5", "Kenaikan berat badan", "Berat badan naik", "berat badan naik gemuk"], ["R69", "Penyakit belum diketahui", "Belum pasti", ""],
  ["R73.9", "Hiperglikemia", "Gula darah tinggi", "gula darah tinggi"],
  // Otot, tulang, sendi
  ["M10.9", "Gout", "Asam urat", "asam urat nyeri sendi jempol"], ["M19.9", "Osteoartritis", "Pengapuran sendi", "sendi kaku nyeri lutut"],
  ["M25.5", "Nyeri sendi", "Nyeri sendi", "nyeri sendi linu"], ["M41.9", "Skoliosis", "Tulang belakang bengkok", "punggung bengkok miring"],
  ["M54.2", "Servikalgia", "Nyeri leher", "leher kaku sakit"], ["M54.3", "Siatika", "Saraf kejepit", "nyeri pinggang menjalar kaki"],
  ["M54.5", "Nyeri punggung bawah", "Nyeri pinggang", "pinggang sakit encok"], ["M54.9", "Nyeri punggung", "Nyeri punggung", "punggung sakit pegal"],
  ["M62.6", "Regangan otot", "Otot tertarik", "otot tertarik nyeri berolahraga"], ["M77.1", "Epikondilitis lateral", "Tennis elbow", "siku nyeri"],
  ["M79.1", "Mialgia", "Pegal otot", "pegal nyeri otot"], ["M79.6", "Nyeri ekstremitas", "Nyeri tangan atau kaki", "nyeri tangan kaki"],
  // Kulit
  ["L01.0", "Impetigo", "Cacar nanah", "luka bernanah koreng"], ["L02.9", "Abses kulit", "Bisul", "bisul bengkak bernanah"],
  ["L03.9", "Selulitis", "Radang jaringan kulit", "kulit merah bengkak panas nyeri"], ["L08.9", "Infeksi kulit lokal", "Infeksi kulit", "kulit bernanah merah"],
  ["L20.9", "Dermatitis atopik", "Eksim", "eksim kulit kering gatal"], ["L21.0", "Seboroik kapitis", "Ketombe", "ketombe kepala gatal"],
  ["L21.9", "Dermatitis seboroik", "Dermatitis berminyak", "kulit berminyak bersisik gatal"], ["L23.9", "Dermatitis kontak alergi", "Alergi kulit", "gatal merah setelah menyentuh"],
  ["L24.9", "Dermatitis kontak iritan", "Iritasi kulit", "kulit perih merah terkena sabun"], ["L25.9", "Dermatitis kontak", "Kulit meradang", "kulit merah gatal"],
  ["L29.9", "Pruritus", "Gatal", "gatal"], ["L30.9", "Dermatitis", "Gatal kulit", "gatal ruam merah"],
  ["L50.9", "Urtikaria", "Biduran", "biduran bentol gatal"], ["L55.9", "Luka bakar matahari", "Kulit terbakar matahari", "kulit terbakar merah matahari"],
  ["L60.0", "Kuku tumbuh ke dalam", "Kuku menusuk", "kuku jempol kaki nyeri bengkak"], ["L70.0", "Akne vulgaris", "Jerawat", "jerawat wajah"],
  ["L70.9", "Akne", "Jerawat meradang", "jerawat bengkak"], ["L74.3", "Miliaria", "Biang keringat", "biang keringat bintik gatal panas"],
  ["L84", "Kapalan", "Mata ikan", "kulit tebal kaki nyeri"], ["L91.0", "Parut hipertrofik (keloid)", "Keloid", "bekas luka menonjol"],
  // Mata dan telinga
  ["H00.0", "Hordeolum", "Bintitan", "bintitan kelopak mata bengkak"], ["H00.1", "Kalazion", "Benjolan kelopak mata", "kelopak mata benjolan"],
  ["H10.1", "Konjungtivitis alergi akut", "Mata alergi", "mata gatal merah berair"], ["H10.9", "Konjungtivitis", "Mata merah", "mata merah belekan"],
  ["H52.0", "Hipermetropia", "Rabun dekat", "sulit melihat dekat"], ["H52.1", "Miopia", "Rabun jauh", "sulit melihat papan tulis jauh"],
  ["H52.2", "Astigmatisme", "Mata silinder", "pandangan kabur bayang"], ["H52.4", "Presbiopia", "Mata tua", "sulit membaca dekat"],
  ["H53.8", "Gangguan penglihatan", "Penglihatan kabur", "penglihatan kabur buram"], ["H57.1", "Nyeri mata", "Mata nyeri", "mata nyeri pedih"],
  ["H60.9", "Otitis eksterna", "Radang liang telinga", "telinga nyeri gatal keluar cairan"], ["H61.2", "Serumen impaksi", "Telinga tersumbat kotoran", "telinga penuh kotoran tuli"],
  ["H66.9", "Otitis media", "Radang telinga", "telinga sakit berdengung"], ["H92.0", "Otalgia", "Sakit telinga", "telinga sakit"],
  ["H93.1", "Tinitus", "Telinga berdenging", "telinga berdenging"], ["T15.9", "Benda asing di mata", "Mata kemasukan", "mata kemasukan debu perih"],
  ["T16", "Benda asing di telinga", "Telinga kemasukan", "telinga kemasukan serangga"],
  // Kewanitaan dan saluran kemih
  ["N23", "Kolik ginjal", "Nyeri pinggang kolik", "nyeri pinggang menjalar kencing"], ["N30.0", "Sistitis akut", "Radang kandung kemih", "perih kencing sering kencing"],
  ["N39.0", "Infeksi saluran kemih", "Anyang-anyangan", "perih kencing sering kencing"], ["N76.0", "Vaginitis akut", "Radang kemaluan", "kemaluan gatal perih keputihan"],
  ["N89.8", "Keputihan", "Keputihan", "keputihan"], ["N91.2", "Amenore", "Tidak haid", "terlambat haid tidak haid"],
  ["N92.0", "Menstruasi banyak dan sering", "Haid banyak", "haid banyak darah deras"], ["N92.6", "Menstruasi tidak teratur", "Haid tidak teratur", "haid tidak teratur"],
  ["N94.3", "Sindrom pra-haid", "Pra-haid", "sebelum haid mudah marah nyeri payudara"], ["N94.4", "Dismenore primer", "Nyeri haid", "haid kram perut"],
  ["N94.6", "Dismenore", "Nyeri haid", "haid kram perut"], ["Z30.9", "Pelayanan kontrasepsi", "KB", "kontrasepsi kb"],
  ["Z32.1", "Kehamilan terkonfirmasi", "Hamil", "hamil telat haid tes positif"], ["Z33", "Keadaan hamil", "Hamil (kontrol lain)", "hamil"],
  // Metabolik dan darah
  ["D50.9", "Anemia defisiensi besi", "Kurang darah (zat besi)", "lemas pucat pusing"], ["D64.9", "Anemia", "Kurang darah", "lemas pucat pusing"],
  ["E10.9", "Diabetes melitus tipe 1", "Kencing manis tipe 1", "gula darah tinggi haus kencing"], ["E11.9", "Diabetes melitus tipe 2", "Kencing manis", "gula darah tinggi"],
  ["E16.2", "Hipoglikemia", "Gula darah rendah", "lemas gemetar keringat dingin lapar"], ["E46", "Malnutrisi energi-protein", "Kurang gizi", "kurus kurang gizi"],
  ["E55.9", "Defisiensi vitamin D", "Kurang vitamin D", "pegal lemas jarang terkena matahari"], ["E61.1", "Defisiensi besi", "Kurang zat besi", "lemas pucat"],
  ["E66.9", "Obesitas", "Kegemukan", "berat badan berlebih gemuk"], ["E86", "Dehidrasi", "Kurang cairan", "lemas haus jarang kencing"],
  ["I10", "Hipertensi", "Darah tinggi", "tensi tinggi pusing tengkuk"], ["I95.9", "Hipotensi", "Darah rendah", "tensi rendah pusing lemas"],
  // Cedera, alergi, lain-lain
  ["S61.9", "Luka terbuka tangan", "Luka tangan", "tangan luka teriris"], ["S80.0", "Kontusio lutut", "Lutut memar", "lutut terbentur memar"],
  ["S93.4", "Terkilir pergelangan kaki", "Keseleo", "keseleo terkilir"], ["T14.0", "Cedera superfisial", "Lecet", "lecet tergores"],
  ["T14.1", "Luka terbuka", "Luka", "luka berdarah tergores"], ["T14.2", "Patah tulang", "Patah tulang", "patah tulang bengkak nyeri"],
  ["T14.3", "Dislokasi, terkilir, dan regangan", "Terkilir", "terkilir bengkak nyeri"], ["T14.9", "Cedera", "Cedera", "cedera jatuh terbentur"],
  ["T17.9", "Benda asing di saluran napas", "Tersedak", "tersedak batuk tersangkut"], ["T18.9", "Benda asing di saluran cerna", "Tertelan benda", "tertelan benda"],
  ["T30.0", "Luka bakar", "Luka bakar", "terkena panas melepuh"], ["T63.4", "Sengatan serangga", "Digigit serangga", "digigit sengat serangga bengkak"],
  ["T67.9", "Efek panas", "Kepanasan", "kepanasan lemas pusing"], ["T75.3", "Mabuk perjalanan", "Mabuk perjalanan", "mabuk perjalanan mual pusing"],
  ["T78.2", "Syok anafilaksis", "Alergi berat", "alergi sesak bengkak wajah lemas"], ["T78.4", "Reaksi alergi", "Alergi", "alergi biduran bentol"],
  ["T88.7", "Efek samping obat", "Alergi obat", "efek samping obat ruam mual"], ["Z00.0", "Pemeriksaan kesehatan umum", "Cek kesehatan", "cek kesehatan surat sehat"],
  ["Z02.7", "Penerbitan surat keterangan medis", "Surat sakit", "surat sakit izin istirahat"], ["Z23", "Imunisasi", "Suntik vaksin", "imunisasi vaksin"],
  ["Z48.0", "Ganti balutan", "Ganti perban", "ganti perban kontrol luka"], ["Z76.0", "Resep ulang", "Obat lanjutan", "lanjut obat resep ulang"],
];

export const BENTUK_KODE = /^[A-Z]\d{2}(\.\d{1,2})?$/;
export const MAKS_SARAN_ICD = 6;
export const PESAN_KODE_BENTUK = "Kode ICD-10 contohnya J06.9.";
export const PESAN_KODE_GANDA = (kode: string) => `Kode ${kode} sudah ada.`;

/** Galat kode untuk ditampilkan, atau null bila sah. `kodeAda`: kode yang sudah dipakai klinik (aktif maupun arsip). */
export function galatKode(masukan: string, kodeAda: readonly string[]): string | null {
  const kode = masukan.trim().toUpperCase();
  if (!BENTUK_KODE.test(kode)) return PESAN_KODE_BENTUK;
  return kodeAda.includes(kode) ? PESAN_KODE_GANDA(kode) : null;
}

/** Saran dari daftar bantu: setiap kata yang diketik harus termuat di kode, nama medis, nama sehari-hari, atau kata keluhan. Kode yang diawali ketikan didahulukan. */
export function cariIcd(ketik: string): SaranIcd[] {
  const kata = ketik.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!kata.length) return [];
  const cocok = DAFTAR_ICD.filter((b) => { const jerami = b.join(" ").toLowerCase(); return kata.every((k) => jerami.includes(k)); });
  // Urutan: kode diawali ketikan, lalu nama sehari-hari memuatnya, lalu sisanya (kata keluhan/nama medis).
  const peringkat = (b: BarisIcd) => (b[0].toLowerCase().startsWith(kata[0]) ? 0 : kata.every((k) => b[2].toLowerCase().includes(k)) ? 1 : 2);
  return cocok.map((b, i) => ({ b, i })).sort((a, c) => peringkat(a.b) - peringkat(c.b) || a.i - c.i).slice(0, MAKS_SARAN_ICD)
    .map(({ b }) => ({ kode: b[0], medis: b[1], nama: b[2], kata: b[3] }));
}

export const PROMPT_ICD = `Saya perawat di UKK asrama putri kampus (±1.200 mahasiswi, tanpa dokter jaga).
Tolong susun daftar penyakit yang sering ditangani UKK seperti ini, dalam tabel:
kode ICD-10 | nama sehari-hari (yang diucapkan mahasiswi) | nama medis | 5 kata keluhan yang biasa diucapkan.
Pakai kode ICD-10 versi WHO 2019 / yang dipakai Kemenkes. Tandai kalau kodenya perlu dicek ulang.`;

export const DAFTAR_ICD_UNTUK_TES = DAFTAR_ICD;
