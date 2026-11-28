/** Satu image, tiga alamat: landing (selalusedia.web.id), demo, dan app asli. Dibaca dari env SEDIA_MODE; bawaan "app". */
export type ModeSedia = "landing" | "demo" | "app";

export const modeSedia = (): ModeSedia => {
  const m = process.env.SEDIA_MODE;
  return m === "landing" || m === "demo" ? m : "app";
};
