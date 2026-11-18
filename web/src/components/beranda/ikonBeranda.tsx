import { Ikon, type NamaIkon } from "../shell/Ikon";

// Nama ikon Beranda (kata di PRD) → ikon yang tersedia di Ikon.tsx; ikon khusus (ktm, panggil, ...) menyusul bila diperlukan.
const PETA: Record<string, NamaIkon> = {
  kalender: "calendar", obat: "beaker", cek: "clipboard-document-list", uang: "banknotes", surat: "clipboard-document-list",
  antre: "user-group", jam: "clock", dompet: "banknotes", grafik: "chart-bar", panggil: "megaphone", ktm: "identification", darurat: "exclamation-triangle", kotak: "shopping-cart", nota: "receipt-percent", tangan: "banknotes",
};
export const IkonBeranda = ({ nama, ukuran }: { nama: string; ukuran?: number }) => <Ikon nama={PETA[nama] ?? "home"} ukuran={ukuran} />;
