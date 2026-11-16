"use client";
import { useEffect, useState } from "react";

const CEK_SERVER_MS = 30_000;
const BATAS_CEK_MS = 5_000;
const ALAMAT_CEK = "/api/ping";

/** Online only when the browser says so AND the server answers a tiny request (LAN up but server down is offline too). */
export function TandaKoneksi() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    let batal = false;
    async function cek() {
      const ok = navigator.onLine && await fetch(ALAMAT_CEK, { cache: "no-store", signal: AbortSignal.timeout(BATAS_CEK_MS) })
        .then((r) => r.ok).catch(() => false);
      if (!batal) setOnline(ok);
    }
    void cek();
    const timer = setInterval(cek, CEK_SERVER_MS);
    addEventListener("online", cek);
    addEventListener("offline", cek);
    return () => { batal = true; clearInterval(timer); removeEventListener("online", cek); removeEventListener("offline", cek); };
  }, []);
  return (
    <span className={`sinyal${online ? "" : " mati"}`} role="status"
      title={online ? "Tersambung ke server UKK" : "Tidak tersambung; data disimpan dulu dan dikirim saat online"}>
      <i /><b>{online ? "Online" : "Offline · tersimpan di perangkat"}</b>
    </span>
  );
}
