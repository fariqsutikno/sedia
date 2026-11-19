import { db } from "../../../../../db";
import { wajibLihatBelanja } from "../../../../../server/belanja/giliran";
import { tempatTerakhirPerObat } from "../../../../../server/belanja/infoNota";
import { keWire } from "../../../../../server/belanja/wire";
import { bungkus, json } from "../../../../../server/http";
import { bacaNotaTersedia } from "../../../../../server/layananLuar/bacaNota";

/** GET /nota/konteks: bahan dialog Catat nota (tempat terakhir tiap obat, ada tidaknya baca foto ✦). */
export const GET = bungkus({}, async ({ sesi }) => {
  wajibLihatBelanja(sesi);
  return json(keWire({ tempatTerakhir: await tempatTerakhirPerObat(db, sesi.klinikId), bacaFoto: bacaNotaTersedia() }));
});
