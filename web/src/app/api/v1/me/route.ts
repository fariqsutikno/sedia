import { bentukMe } from "../../../../server/auth/me";
import { bungkus, json } from "../../../../server/http";

export const GET = bungkus({ tanpaGantiSandi: true }, async ({ sesi }) => json(bentukMe(sesi!)));
