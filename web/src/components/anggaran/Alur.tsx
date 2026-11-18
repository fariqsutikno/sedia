export type Langkah = { judul: string; ket: string; status: "sudah" | "kini" | "belum" };

/** Stepper bertitik (prototipe anggaran): garis menyambung titik yang sudah atau sedang berjalan. */
export function Alur({ langkah }: { langkah: Langkah[] }) {
  return (
    <ol className="ag-alur">
      {langkah.map((l, i) => (
        <li key={l.judul} className={`ag-jk ${l.status}`}><i>{l.status === "sudah" ? "✓" : i + 1}</i><b>{l.judul}</b>{l.ket}</li>
      ))}
    </ol>
  );
}
