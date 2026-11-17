"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { kirimKe, toast } from "../belanja/kirim";

export function TombolTandai({ pola, kunci, hasil, label, utama }: { pola: string; kunci: string; hasil: "wajar" | "ditindak"; label: string; utama?: boolean }) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const tandai = async () => {
    setSibuk(true);
    const h = await kirimKe("/api/v1/aktivitas/tandai", { pola, kunci, hasil });
    setSibuk(false);
    toast(h.ok ? `Ditandai “${label}”. Tercatat atas nama Anda.` : h.pesan);
    if (h.ok) router.refresh();
  };
  return <button type="button" className={`btn sm${utama ? " pri" : ""}`} disabled={sibuk} onClick={tandai}>{label}</button>;
}
