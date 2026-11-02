import { bentukMe } from "../../../../server/auth/me";
import { bungkus, json } from "../../../../server/http";

export const GET = bungkus({}, async ({ sesi }) => json(bentukMe(sesi!)));
