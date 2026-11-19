import { db } from "../../db";
import { HAK } from "../../lib/akses";
import { ambilSesi } from "../../server/auth/sesi";
import { bacaRiwayatAkses } from "../../server/pengaturan/aksesPengguna";
import { bacaPengguna } from "../../server/pengaturan/pengguna";
import { bolehMengubah } from "../../server/pengaturan/simpan";
import { AksesPengguna } from "./AksesPengguna";
import { RiwayatVersi } from "./Bagian";

/** Pengguna & hak. Data diambil di sini (bukan lewat props kartu) supaya kartu bersama tidak berubah; sesi dibagi lewat cache per permintaan. */
export async function BagianPengguna() {
  const sesi = (await ambilSesi())!;
  const [daftar, riwayat] = await Promise.all([bacaPengguna(db, sesi.klinikId), bacaRiwayatAkses(db, sesi.klinikId)]);
  return (
    <>
      <AksesPengguna orang={daftar.pengguna} penggunaId={sesi.penggunaId} boleh={bolehMengubah(sesi.izin, "keuangan")}
        peran={daftar.peran.map((p) => ({ id: p.id, nama: p.nama, pegang: HAK.filter((h) => h.dipegang(p.izin)).map((h) => h.id) }))}
        hak={HAK.map((h) => ({ id: h.id, judul: h.judul, juga: h.juga }))} />
      <RiwayatVersi versi={riwayat} />
    </>
  );
}
