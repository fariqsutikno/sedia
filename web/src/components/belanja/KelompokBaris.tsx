import { JARAK_BELANJA_HARI } from "../../lib/rumus/pesan";

export type KelompokBelanja = "mendesak" | "rutin" | "tahan";
export type KelompokObat = Record<string, KelompokBelanja>; // obatId → kelompok menurut sisa hari stok sekarang

const URUTAN: KelompokBelanja[] = ["mendesak", "rutin", "tahan"];
const JUDUL: Record<KelompokBelanja, [string, string]> = {
  mendesak: ["Mendesak", "Stok habis sebelum barang sempat datang; ajukan hari ini"],
  rutin: ["Belanja rutin", `Bisa digabung dalam satu belanja; tiap obat punya batas ajukan sendiri (dalam ${JARAK_BELANJA_HARI} hari), atau ditambah perawat`],
  tahan: ["Tahan dulu", "Stok masih cukup; jumlah 0, tidak dibeli bulan ini"],
};

/** Jumlah 0 = ditahan; obat yang stoknya masih cukup tetapi dibeli perawat masuk rutin (prototipe belanja.html `grpItem`). */
export const kelompokBaris = (qty: number, kelompokObat: KelompokBelanja | undefined): KelompokBelanja =>
  qty <= 0 ? "tahan" : kelompokObat === undefined || kelompokObat === "tahan" ? "rutin" : kelompokObat;

/** Daftar baris dipecah per kelompok dengan judul "Mendesak · 5" dan penjelasan; `aksi` memberi tombol di kanan judul tiap kelompok. */
export function PerKelompok<T extends { obatId: string; qty: number }>({ baris, kelompok, tampil, aksi }: {
  baris: T[]; kelompok: KelompokObat; tampil: (b: T) => React.ReactNode; aksi?: (k: KelompokBelanja, isi: T[]) => React.ReactNode;
}) {
  return (
    <>
      {URUTAN.map((k) => {
        const isi = baris.filter((b) => kelompokBaris(b.qty, kelompok[b.obatId]) === k);
        if (!isi.length) return null;
        return (
          <div key={k} className="bl-kelompok">
            <div className="bl-ghead"><h3>{JUDUL[k][0]} · {isi.length}</h3><span className="kecil mut">{JUDUL[k][1]}</span>{aksi && <span className="row bl-ghead-aksi">{aksi(k, isi)}</span>}</div>
            <div className="bl-daftar">{isi.map(tampil)}</div>
          </div>
        );
      })}
    </>
  );
}

export const Legenda = () => (
  <div className="bl-legenda"><span><span className="bl-sedia">✦ </span>dari usulan SEDIA</span><span>tanpa tanda: ditambah perawat</span><span>Kelompok otomatis dari sisa hari stok</span></div>
);
