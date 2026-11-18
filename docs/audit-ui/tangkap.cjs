// Capture prototype vs product pages at matching content widths + measure style drift.
// Pakai: (1) cd sedia-prototipe/mockup && python3 -m http.server 8765 --bind 127.0.0.1  (2) dev server :3000 jalan  (3) cd code/web && NODE_PATH=$PWD/node_modules node ../docs/audit-ui/tangkap.cjs /tmp/cap stok beranda
// Login sebagai laila: sesi laila di browser lain ikut keluar. anggaran butuh wisnu (perawat tidak punya hak).
const { chromium } = require("@playwright/test");
const fs = require("fs");
const OUT = process.argv[2];
const PAGES = process.argv.slice(3).length ? process.argv.slice(3) : ["beranda","pemeriksaan","mahasiswi","stok","belanja","anggaran","biaya","perkiraan","laporan","katalog","aktivitas","pengaturan","antrean-tv","kios"];
const PROTO = "http://127.0.0.1:8765/halaman/";
const APP = "http://localhost:3000";
const NAV_W = 236;
const W = 1440, H = 1000;
const LAYAR_PENUH = new Set(["antrean-tv", "kios"]);

function ukur() {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
  const root = document.querySelector("main") || document.querySelector(".wrap") || document.body;
  const txt = (e) => (e.innerText || e.value || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 40);
  const tombol = [...root.querySelectorAll("button, a.btn, [role=button], input[type=submit]")].filter(vis).map((e) => {
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    return { t: txt(e), h: Math.round(r.height), rad: s.borderTopLeftRadius, fs: s.fontSize, fw: s.fontWeight, pad: s.paddingLeft, bg: s.backgroundImage !== "none" ? "gradien" : s.backgroundColor, bd: s.borderTopWidth + " " + s.borderTopColor, cls: String(e.className).slice(0, 40) };
  });
  const garisBawah = [...root.querySelectorAll("*")].filter((e) => vis(e) && getComputedStyle(e).textDecorationLine.includes("underline")).map((e) => ({ tag: e.tagName.toLowerCase(), t: txt(e), cls: String(e.className).slice(0, 40) }));
  const tautanTeks = [...root.querySelectorAll("a")].filter((e) => vis(e) && !/\bbtn\b/.test(e.className) && getComputedStyle(e).backgroundColor === "rgba(0, 0, 0, 0)").map((e) => ({ t: txt(e), cls: String(e.className).slice(0, 40), warna: getComputedStyle(e).color }));
  const judul = [...root.querySelectorAll("h1,h2,h3,h4")].filter(vis).map((e) => { const s = getComputedStyle(e); return { tag: e.tagName.toLowerCase(), t: txt(e), fs: s.fontSize, fw: s.fontWeight }; });
  // button rows that wrapped: a flex container whose visible direct button-ish children sit on different lines
  const turun = [];
  for (const el of root.querySelectorAll("*")) {
    const s = getComputedStyle(el); if (!vis(el) || !s.display.includes("flex") || s.flexDirection.startsWith("column")) continue;
    const anak = [...el.children].filter((c) => vis(c) && (c.matches("button,a,input,select,.btn,form,label") || c.querySelector(":scope > button, :scope > input")));
    if (anak.length < 2) continue;
    const tops = new Set(anak.map((c) => Math.round(c.getBoundingClientRect().top / 8)));
    if (tops.size > 1) turun.push({ cls: String(el.className).slice(0, 50), isi: anak.map(txt).join(" | ").slice(0, 120) });
  }
  const kartu = [...root.querySelectorAll(".card")].filter(vis).slice(0, 6).map((e) => { const s = getComputedStyle(e); return { pad: s.padding, rad: s.borderTopLeftRadius }; });
  const besar = [...root.querySelectorAll("*")].filter((e) => vis(e) && e.children.length === 0 && parseFloat(getComputedStyle(e).fontSize) >= 20 && txt(e)).map((e) => ({ t: txt(e), fs: getComputedStyle(e).fontSize, tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 30) })).slice(0, 25);
  const input = [...root.querySelectorAll("input:not([type=checkbox]):not([type=radio]),select")].filter(vis).map((e) => ({ ph: (e.placeholder || e.name || "").slice(0, 30), h: Math.round(e.getBoundingClientRect().height), rad: getComputedStyle(e).borderTopLeftRadius }));
  const luber = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
  return { tombol, garisBawah, tautanTeks, judul, turun, kartu, besar, input, luber };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const hasil = {};
  // prototype: page alone at content width (index.html shows it in an iframe beside a 236px nav)
  const pp = await browser.newPage({ viewport: { width: W - NAV_W, height: H } });
  // product
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  const ap = await ctx.newPage();
  await ap.goto(APP + "/masuk");
  await ap.getByLabel("Nama pengguna").fill("laila");
  await ap.getByLabel("Kata sandi").fill("sedia123");
  await ap.getByRole("button", { name: "Masuk" }).click();
  await ap.waitForURL(/beranda/);
  for (const h of PAGES) {
    const full = LAYAR_PENUH.has(h);
    await pp.setViewportSize({ width: full ? W : W - NAV_W, height: H });
    await pp.goto(PROTO + h + ".html", { waitUntil: "networkidle" });
    await pp.waitForTimeout(500);
    await pp.screenshot({ path: `${OUT}/${h}-proto.png`, fullPage: true });
    await ap.goto(APP + "/" + h, { waitUntil: "networkidle" });
    await ap.waitForTimeout(800);
    // main scrolls inside a 100dvh grid: grow the viewport to the content so one shot shows everything
    const tinggi = await ap.evaluate(() => { const m = document.querySelector("main"); return m ? m.scrollHeight + 56 : document.documentElement.scrollHeight; });
    await ap.setViewportSize({ width: W, height: Math.min(Math.max(tinggi, H), 6000) });
    await ap.waitForTimeout(300);
    const el = full ? null : await ap.$("main");
    if (el) await el.screenshot({ path: `${OUT}/${h}-app.png` }); else await ap.screenshot({ path: `${OUT}/${h}-app.png`, fullPage: true });
    hasil[h] = { proto: await pp.evaluate(ukur), app: await ap.evaluate(ukur) };
    await ap.setViewportSize({ width: W, height: H });
    // phone
    await pp.setViewportSize({ width: 390, height: 844 });
    await pp.reload({ waitUntil: "networkidle" }); await pp.waitForTimeout(300);
    await pp.screenshot({ path: `${OUT}/${h}-proto-hp.png`, fullPage: true });
    await ap.setViewportSize({ width: 390, height: 844 });
    await ap.reload({ waitUntil: "networkidle" }); await ap.waitForTimeout(500);
    const th = await ap.evaluate(() => { const m = document.querySelector("main"); return m ? m.scrollHeight + 120 : document.documentElement.scrollHeight; });
    await ap.setViewportSize({ width: 390, height: Math.min(Math.max(th, 844), 6000) });
    await ap.waitForTimeout(300);
    await ap.screenshot({ path: `${OUT}/${h}-app-hp.png` });
    hasil[h].hpLuber = { proto: await pp.evaluate(() => document.documentElement.scrollWidth > 391), app: await ap.evaluate(() => { const m = document.querySelector("main"); return document.documentElement.scrollWidth > 391 || (m && m.scrollWidth > m.clientWidth + 1); }) };
    await ap.setViewportSize({ width: W, height: H });
    console.log("ok", h);
  }
  fs.writeFileSync(`${OUT}/ukur.json`, JSON.stringify(hasil, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
