import Link from "next/link";
import { KATEGORI_TINDAKAN, NAMA_BOLEH_OLEH, type TindakanKlinik } from "../../lib/tindakan";
import { cocokKata } from "../../lib/katalog";
import { FormTindakan, TombolGeser } from "./TindakanForm";
import "../../styles/tindakan.css";

type Props = {
  daftar: TindakanKlinik[]; tarif: { bhp: Record<string, number>; jasa: Record<string, number> };
  q: string; kategori: string; arsip: boolean; pilih: string; tambah: boolean; boleh: boolean;
};

/** Katalog › Tindakan: tabel tindakan klinik dan editornya. Tarif hanya ditampilkan; diatur di Pengaturan. */
export function TindakanKatalog({ daftar, tarif, q, kategori, arsip, pilih, tambah, boleh }: Props) {
  const href = (o: Record<string, string>) => `/katalog?${new URLSearchParams(Object.entries({ tab: "tindakan", q, kat: kategori, arsip: arsip ? "1" : "", ...o }).filter(([, v]) => v)).toString()}`;
  const sumber = daftar.filter((t) => t.aktif !== arsip);
  const tampil = sumber.filter((t) => (!kategori || t.kategori === kategori) && (!q || cocokKata(q, t.nama, t.icd9 ?? "")));
  const adaArsip = daftar.some((t) => !t.aktif);
  // Panah urutan hanya di tampilan penuh (aktif, tanpa saringan); selain itu urutan di layar bukan urutan sebenarnya.
  const bolehGeser = boleh && !arsip && !q && !kategori;
  const dipilih = daftar.find((t) => t.id === pilih);
  const panel = tambah && boleh ? "tambah" : pilih ? "ubah" : null;
  const nomorAktif = new Map(daftar.filter((t) => t.aktif).map((t, i) => [t.id, i + 1]));
  const jumlahAktif = nomorAktif.size;

  return (
    <div className="kt-lay tdk-lay">
      <section className="card" id="daftar" aria-label="Daftar tindakan">
        {arsip && <p className="note">Diarsipkan: tidak muncul sebagai tombol di Pemeriksaan. Kunjungan dan Biaya lama tetap menampilkannya. Bisa dipulihkan.</p>}
        <div className="between"><h2>{q ? `${tampil.length} hasil untuk “${q}”` : arsip ? "Tindakan diarsipkan" : "Tindakan di UKK"}</h2>
          <div className="row">{boleh && <Link className="btn pri sm" href={href({ tambah: "1", pilih: "" })}>+ Tambah tindakan</Link>}</div></div>
        <nav className="chips tdk-saring" aria-label="Kategori">
          {["", ...KATEGORI_TINDAKAN].map((k) => <Link key={k || "semua"} className={`tag ${kategori === k ? "t-biru" : "t-abu"}`} aria-current={kategori === k ? "true" : undefined} href={href({ kat: k })}>{k || "Semua kategori"}</Link>)}
        </nav>
        {tampil.length ? (
          <div className="tbl geser"><table className="tdk-tabel">
            <thead><tr><th>Nama</th><th>ICD-9-CM</th><th>Kategori</th><th>Boleh dikerjakan</th><th>Di Pemeriksaan</th><th>Urutan</th></tr></thead>
            <tbody>{tampil.map((t) => (
              <tr key={t.id} className={t.id === pilih ? "on" : ""}>
                <td><Link href={href({ pilih: t.id, tambah: "" })} aria-label={`Buka ${t.nama}`}><b>{t.nama}</b></Link>{!t.aktif && <> <span className="tag t-abu">Arsip</span></>}</td>
                <td>{t.icd9 ? <span className="kode">{t.icd9}</span> : "—"}</td>
                <td>{t.kategori}</td>
                <td>{NAMA_BOLEH_OLEH[t.bolehOleh]}</td>
                <td><span className="tdk-tanda">{t.tombolCepat && <span className="tag t-ok">Tombol cepat</span>}{t.perluVital && <span className="tag t-biru">Tanda vital</span>}{!t.tombolCepat && !t.perluVital && "—"}</span></td>
                <td>{t.aktif ? (
                  <span className="tdk-urut">{bolehGeser && <TombolGeser id={t.id} nama={t.nama} arah="naik" mati={nomorAktif.get(t.id) === 1} />}<span>{nomorAktif.get(t.id)}</span>{bolehGeser && <TombolGeser id={t.id} nama={t.nama} arah="turun" mati={nomorAktif.get(t.id) === jumlahAktif} />}</span>
                ) : "—"}</td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : (
          <div className="kosong"><p>{q || kategori ? "Tidak ada tindakan yang cocok. Cek ejaan atau pilih Semua kategori." : arsip ? "Belum ada tindakan yang diarsipkan." : "Belum ada tindakan."}</p>
            {boleh && !arsip && !q && !kategori && <Link className="btn pri" href={href({ tambah: "1" })}>+ Tambah tindakan pertama</Link>}</div>
        )}
        {adaArsip && <Link className="btn sm" href={href({ arsip: arsip ? "" : "1", pilih: "" })}>{arsip ? "← Kembali ke yang aktif" : "Lihat yang diarsipkan"}</Link>}
        <p className="small muted tdk-jejak">Tarif tindakan diatur di <Link href="/pengaturan?bagian=bhp">Pengaturan</Link>. Setiap perubahan tercatat di Catatan aktivitas. Tidak ada Hapus.</p>
      </section>
      {panel && (
        <aside className="kt-panel" aria-label="Editor tindakan">
          <Link className="btn sm" href={href({ pilih: "", tambah: "" })}>✕ Tutup</Link>
          {panel === "tambah" ? <section className="card"><h2>Tindakan baru</h2><FormTindakan semuaNama={daftar.map((t) => t.nama)} /></section>
            : dipilih ? <section className="card" aria-label={`Editor ${dipilih.nama}`}><h2>{dipilih.nama}</h2>
              {boleh ? <FormTindakan key={dipilih.id} awal={dipilih} semuaNama={daftar.map((t) => t.nama)} tarif={{ bhp: tarif.bhp[dipilih.nama] ?? 0, jasa: tarif.jasa[dipilih.nama] ?? 0 }} />
                : <p className="muted">Anda hanya bisa melihat. Perawat yang mengubah daftar tindakan.</p>}</section>
              : <section className="card"><p className="muted">Data tidak ditemukan.</p></section>}
        </aside>
      )}
    </div>
  );
}
