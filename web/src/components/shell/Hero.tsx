/** Kepala halaman: judul + kalimat di kiri, aksi kecil di kanan atas (`aksiAtas`), isi lain (cari, tombol, tab, pita angka) di baris penuh di bawah. */
export function Hero({ judul, kalimat, aksiAtas, children }: { judul: string; kalimat?: string; aksiAtas?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="hero">
      <div className="sp" style={{ alignItems: "flex-start" }}>
        <div>
          <h1>{judul}</h1>
          {kalimat && <div className="sub">{kalimat}</div>}
        </div>
        {aksiAtas && <div className="row">{aksiAtas}</div>}
      </div>
      {children && <div className="hero-row">{children}</div>}
    </div>
  );
}
