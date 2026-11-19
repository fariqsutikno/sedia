import { NAMA_GOLONGAN, formatHp, tautanWa, type GolonganObat } from "../../lib/katalog";

const TAG_GOLONGAN: Record<GolonganObat, string> = { bebas: "t-ok", bebas_terbatas: "t-biru", keras: "t-merah" };

/** Tag golongan obat; obat keras bergembok. Dipakai profil Katalog dan laci profil. */
export const TagGolongan = ({ golongan }: { golongan: GolonganObat }) => (
  <span className={`tag ${TAG_GOLONGAN[golongan]}`}>{golongan === "keras" ? "🔒 " : ""}{NAMA_GOLONGAN[golongan]}</span>
);

/** Tombol Telepon dan WhatsApp; kosong bila nomor belum diisi. */
export const KontakPemasok = ({ telepon }: { telepon: string | null }) => telepon
  ? <div className="row"><a className="btn sm" href={`tel:${telepon}`} aria-label={`Telepon ${formatHp(telepon)}`}>{formatHp(telepon)}</a><a className="btn sm" href={tautanWa(telepon)} target="_blank" rel="noopener noreferrer">WhatsApp</a></div>
  : <p className="small muted">No. HP belum diisi.</p>;
