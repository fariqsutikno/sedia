"use client";
import { useRouter } from "next/navigation";
import { useRef, type ReactNode } from "react";

const JEDA_KETIK_MS = 300;

/** Cari dan saring langsung berlaku (tanpa tombol): mengetik menunggu jeda, pilihan lain seketika. */
export function FormSaring({ children }: { children: ReactNode }) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const terapkan = (form: HTMLFormElement) => {
    const kueri = new URLSearchParams([...new FormData(form)].flatMap(([k, v]) => (typeof v === "string" && v ? [[k, v]] : [])));
    router.replace(`/aktivitas?${kueri}`);
  };
  return (
    <form method="get" className="ak-alat" aria-label="Cari dan saring" onSubmit={(e) => { e.preventDefault(); clearTimeout(timer.current); terapkan(e.currentTarget); }}
      onChange={(e) => { const f = e.currentTarget; clearTimeout(timer.current); timer.current = setTimeout(() => terapkan(f), e.target instanceof HTMLInputElement && e.target.type === "search" ? JEDA_KETIK_MS : 0); }}>
      {children}
    </form>
  );
}
