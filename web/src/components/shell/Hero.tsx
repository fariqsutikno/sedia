export function Hero({ judul, kalimat, aksi }: { judul: string; kalimat?: string; aksi?: React.ReactNode }) {
  return (
    <div className="hero">
      <div>
        <h1>{judul}</h1>
        {kalimat && <p style={{ margin: "4px 0 0" }} className="muted">{kalimat}</p>}
      </div>
      {aksi && <div className="row">{aksi}</div>}
    </div>
  );
}
