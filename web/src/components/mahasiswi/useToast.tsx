"use client";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

const TOAST_MS = 4000;
/** Pesan singkat di bawah layar. `tampil` mengganti pesan sebelumnya; `node` dipasang sekali di komponen. */
export function useToast() {
  const [pesan, setPesan] = useState("");
  useEffect(() => {
    if (!pesan) return;
    const t = setTimeout(() => setPesan(""), TOAST_MS);
    return () => clearTimeout(t);
  }, [pesan]);
  const tampil = useCallback((p: string) => setPesan(p), []);
  const node = pesan ? createPortal(<div className="toast" role="status" style={{ zIndex: 70 }}>{pesan}</div>, document.body) : null;
  return { tampil, node };
}
