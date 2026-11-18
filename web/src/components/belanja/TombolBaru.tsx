"use client";
import { useRouter } from "next/navigation";
import { BeliMendesak, type BeliMendesakProps } from "./BeliMendesak";
import { TombolDialog, TombolLangsung } from "./DialogAksi";
import { toast } from "./kirim";

/** Membuat (atau membuka kembali) pengajuan rutin; `kepala` = tombol putih di kepala halaman. */
export function TombolRutin({ kepala }: { kepala?: boolean }) {
  const router = useRouter();
  return (
    <TombolLangsung label="+ Pengajuan rutin" id="baru" aksi="rutin" kelas="pri" kepala={kepala} sesudah={(h) => {
      if (h.sudahAda) toast("Masih ada pengajuan rutin yang belum diajukan.");
      router.push(`/belanja?buka=${h.berkasId}`);
    }} />
  );
}

/** Tombol kepala halaman untuk Perawat: pengajuan rutin dan beli mendesak. */
export function TombolBaru({ mendesak }: { mendesak: BeliMendesakProps }) {
  return (
    <>
      <TombolRutin kepala />
      <TombolDialog kepala label="+ Beli mendesak" dialog={(tutup) => <BeliMendesak {...mendesak} onTutup={tutup} />} />
    </>
  );
}
