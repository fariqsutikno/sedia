"use client";
import { useState } from "react";
import { rp } from "../../lib/format";
import { DialogAksi, TombolDialog } from "./DialogAksi";
import { PANJANG_PIN } from "../../lib/aturanBelanja";
import { kirimAksi, kirimKe } from "./kirim";

const ALASAN_KEMBALI = ["Nilai terlalu besar", "Kurangi jumlahnya", "Tunggu pencairan dari pusat"];

/** Tahap Menunggu pimpinan, pimpinan: setujui nilai yang dibekukan Keuangan (PIN) atau kembalikan ke Keuangan dengan alasan. */
export function PutusanPimpinan({ berkasId, nilai, punyaPin }: { berkasId: string; nilai: number; punyaPin: boolean }) {
  const [alasan, setAlasan] = useState("");
  return (
    <div className="bl-aksi">
      <TombolDialog label="Kembalikan ke keuangan" kelas="bl-bahaya" dialog={(tutup) => (
        <DialogAksi judul="Kembalikan ke keuangan" perluPin={false} onTutup={tutup} akibat="Keuangan membaca alasan Anda, lalu mengurangi atau memutuskan ulang. Tercatat di riwayat pengajuan."
          tombol={[{ label: "Kembalikan", kelas: "bl-merah-btn", nonaktif: !alasan.trim(), alasan: "Tulis alasan dulu.", sukses: "Dikembalikan ke keuangan dengan alasan.", kirim: () => kirimAksi(berkasId, "kembalikan_pimpinan", { alasan }) }]}>
          <div className="row">{ALASAN_KEMBALI.map((a) => <button key={a} type="button" className="btn sm" onClick={() => setAlasan(a)}>{a}</button>)}</div>
          <textarea rows={3} placeholder="Tulis alasan…" aria-label="Alasan dikembalikan" value={alasan} onChange={(e) => setAlasan(e.target.value)} />
        </DialogAksi>
      )} />
      {!punyaPin ? <AturPin /> : <TombolDialog label={`Setujui · ${rp(nilai)}`} kelas="pri" dialog={(tutup) => (
        <DialogAksi judul="Setujui belanja" perluPin onTutup={tutup}
          akibat={`Menyetujui ${rp(nilai)}. Nama Anda tercatat sebagai pimpinan yang menyetujui. Sesudahnya keuangan bisa mulai berbelanja.`}
          tombol={[{ label: "Ya, setujui", sukses: `Disetujui ${rp(nilai)}.`, kirim: (pin) => kirimAksi(berkasId, "setujui_pimpinan", { pin }) }]} />
      )} />}
    </div>
  );
}

/** PIN pertama kali: ditetapkan sendiri dengan kata sandi akun sebagai bukti, supaya tidak ada orang lain yang tahu PIN-nya. */
function AturPin() {
  const [sandi, setSandi] = useState("");
  const [pin, setPin] = useState("");
  const siap = sandi.length > 0 && new RegExp(`^\\d{${PANJANG_PIN}}$`).test(pin);
  return (
    <TombolDialog label="Atur PIN dulu untuk menyetujui" kelas="pri" dialog={(tutup) => (
      <DialogAksi judul="Atur PIN Anda" perluPin={false} onTutup={tutup} akibat={`PIN ${PANJANG_PIN} angka dipakai tiap kali Anda menyetujui. Jangan beri tahu siapa pun; hanya Anda yang menetapkannya.`}
        tombol={[{ label: "Simpan PIN", nonaktif: !siap, alasan: `Isi kata sandi dan PIN ${PANJANG_PIN} angka.`, sukses: "PIN tersimpan. Sekarang Anda bisa menyetujui.", kirim: () => kirimKe("/api/v1/me/pin", { sandi, pin }) }]}>
        <div className="field"><label htmlFor="sandi-pin">Kata sandi akun Anda</label>
          <input id="sandi-pin" type="password" autoComplete="current-password" value={sandi} onChange={(e) => setSandi(e.target.value)} /></div>
        <div className="field"><label htmlFor="pin-baru">PIN baru ({PANJANG_PIN} angka)</label>
          <input id="pin-baru" type="password" inputMode="numeric" autoComplete="new-password" maxLength={PANJANG_PIN} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} /></div>
      </DialogAksi>
    )} />
  );
}

/** Keuangan menarik berkas dari pimpinan (pimpinan berhalangan, atau batas diubah): kembali ke Diajukan untuk diputuskan ulang. */
export function TarikDariPimpinan({ berkasId }: { berkasId: string }) {
  const [alasan, setAlasan] = useState("");
  return (
    <div className="bl-aksi">
      <TombolDialog label="Tarik kembali dari pimpinan" kelas="" dialog={(tutup) => (
        <DialogAksi judul="Tarik kembali dari pimpinan" perluPin={false} onTutup={tutup} akibat="Pengajuan kembali ke tahap Diajukan; Anda memutuskan ulang. Persetujuan pimpinan yang belum diberikan tidak berlaku."
          tombol={[{ label: "Tarik kembali", nonaktif: !alasan.trim(), alasan: "Tulis alasan dulu.", sukses: "Ditarik kembali. Silakan putuskan ulang.", kirim: () => kirimAksi(berkasId, "tarik", { alasan }) }]}>
          <textarea rows={3} placeholder="mis. Pimpinan sedang tidak di tempat" aria-label="Alasan menarik kembali" value={alasan} onChange={(e) => setAlasan(e.target.value)} />
        </DialogAksi>
      )} />
    </div>
  );
}
