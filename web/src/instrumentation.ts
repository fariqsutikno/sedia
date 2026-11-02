export async function register() {
  if (process.env.NODE_ENV === "production") {
    if (process.env.SEDIA_TRUST_PROXY !== "1") {
      console.warn("SEDIA: SEDIA_TRUST_PROXY is not set; the client IP is unknown, so the sign-in limit is global only. Set SEDIA_TRUST_PROXY=1 behind the TLS proxy.");
    }
    if (!process.env.SEDIA_ORIGIN && process.env.SEDIA_TRUST_PROXY !== "1") {
      console.warn("SEDIA: neither SEDIA_ORIGIN nor SEDIA_TRUST_PROXY is set; the Origin check compares against the Host header, which a proxy may rewrite. Set SEDIA_ORIGIN to the public https address.");
    }
  }
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { mulaiSapuHarian } = await import("./server/stok/sapu");
    mulaiSapuHarian();
  }
}
