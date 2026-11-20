import type { SesiAktif } from "./sesi";

/** The `/me` body (docs/07-api-spec.md §15.2). Explicit fields only: never hashes or tokens. */
export function bentukMe(s: SesiAktif) {
  return {
    nama: s.nama, nama_pendek: s.namaPendek, jabatan: s.jabatan, paket: s.paketNama, izin: s.izin,
    flags: { dokter: s.flags.dokter, apoteker_pj: s.flags.apotekerPj, lihat_rupiah: s.flags.lihatRupiah },
    profil_fasilitas: s.profil, mode_data: s.modeData,
    halaman: s.halaman, menu_hp: s.menuHp, wajib_ganti_sandi: s.wajibGantiSandi,
  };
}
