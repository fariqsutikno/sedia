import { tambahHari, tglPanjang } from "../../lib/tanggal";
import type { SuratData } from "../../server/pemeriksaan/surat";

const Baris = ({ k, v, tebal }: { k: string; v: string; tebal?: boolean }) => (v ? <tr><td>{k}</td><td>{tebal ? <b>{v}</b> : v}</td></tr> : null);

/** Surat istirahat atau rujukan (pemeriksaan.md §3.14). Baris tabel yang kosong tidak ditampilkan. */
export function LembarSurat({ s }: { s: SuratData }) {
  const { orang } = s;
  const pegawai = orang.jenis !== "mahasiswi";
  const tgl = tglPanjang(s.tanggal);
  const istirahat = s.jenis === "SK";
  const akhir = s.hari ? tglPanjang(tambahHari(s.tanggal, s.hari - 1)) : tgl;
  return (
    <article className="sj-kertas" aria-label={istirahat ? "Surat keterangan istirahat" : "Surat rujukan"}>
      <div className="sj-unit">UNIT KESEHATAN KAMPUS<span>Asrama Putri</span></div>
      <div className="sj-isi">
      <h3>{istirahat ? "SURAT KETERANGAN ISTIRAHAT" : "SURAT RUJUKAN"}</h3>
      <p className="sj-no">No. {s.nomor ?? `${istirahat ? "SK" : "RJ"}-UKK/… (diberikan saat Selesai)`}</p>
      {istirahat ? <p>Yang bertanda tangan di bawah ini, perawat Unit Kesehatan Kampus STDI Imam Syafi&apos;i Jember, menerangkan bahwa:</p>
        : <p>Kepada Yth.<br />Dokter / petugas jaga <b>{s.tujuan}</b><br />di tempat<br />Mohon pemeriksaan dan penanganan lebih lanjut untuk:</p>}
      <table><tbody>
        <Baris k="Nama" v={orang.nama} tebal />
        <Baris k={pegawai ? "NIP" : "NIM"} v={orang.nomorIdentitas} />
        <Baris k={pegawai ? "Jabatan" : "Prodi / angkatan"} v={`${orang.unit}${orang.angkatan ? ` · ${orang.angkatan}` : ""}`} />
        <Baris k="Kamar" v={orang.kamar ?? ""} />
        {!istirahat && <><Baris k="Tempat, tgl lahir" v={orang.tempatTglLahir} /><Baris k="Alamat" v={orang.alamat} /><Baris k="Alergi obat" v={orang.alergi.length ? orang.alergi.join(", ") : "Tidak ada"} /></>}
      </tbody></table>
      {istirahat ? (
        <p>telah diperiksa di Unit Kesehatan Kampus pada {tgl}{s.penyakit ? <> karena <b>{s.penyakit.toLowerCase()}</b></> : null}, dan perlu istirahat selama <b>{s.hari} hari</b> ({s.hari && s.hari > 1 ? `${tgl} – ${akhir}` : tgl}).<br />Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.</p>
      ) : (
        <>
          <table><tbody>
            <Baris k="Keluhan" v={s.keluhan} /><Baris k="Tanda vital" v={s.vital} /><Baris k="Dugaan penyakit" v={s.penyakit ?? ""} />
            <Baris k="Sudah diberikan" v={s.penanganan} /><Baris k="Alasan dirujuk" v={s.alasan} tebal />
          </tbody></table>
          <p>Atas perhatian dan kerja samanya kami ucapkan terima kasih.</p>
        </>
      )}
      <footer>
        <div className="sj-qr">{s.qr ? <div dangerouslySetInnerHTML={{ __html: s.qr }} /> : <div className="sj-qr-kosong">QR</div>}<span>Pindai untuk cek keaslian</span></div>
        <div className="sj-ttd"><div>Jember, {tgl}{s.hijriah && <> / {s.hijriah}</>}</div><div>{s.jabatanTtd || "Perawat UKK"},</div>
          <div className="sj-kotak">✓ Ditandatangani secara elektronik<br /><span>{tgl}, {s.jam} WIB</span></div>
          <u>{s.perawat}</u>{!s.jabatanTtd && <div>Perawat Unit Kesehatan Kampus</div>}</div>
      </footer>
      </div>
    </article>
  );
}
