import { bacaJson, bungkus, json } from "../../../../server/http";
import { masukanMahasiswi } from "../../../../server/mahasiswi/masukan";
import { tambahMahasiswi } from "../../../../server/mahasiswi/ubah";
import { dariWire, galatIsianBody } from "../../../../lib/mahasiswi/wire";

const BODY_MAKS_BYTE = 64_000;

export const POST = bungkus({}, async ({ req, sesi }) => {
  const hasil = await tambahMahasiswi(sesi!, masukanMahasiswi(dariWire(await bacaJson(req, BODY_MAKS_BYTE))), new Date());
  return "galat" in hasil ? json(galatIsianBody(hasil.galat), { status: 422 }) : json({ nomor: hasil.nomor }, { status: 201 });
});
