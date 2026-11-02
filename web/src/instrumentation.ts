export function register() {
  if (process.env.NODE_ENV === "production" && process.env.SEDIA_TRUST_PROXY !== "1") {
    console.warn("SEDIA: SEDIA_TRUST_PROXY is not set; the client IP is unknown, so the sign-in limit is global only. Set SEDIA_TRUST_PROXY=1 behind the TLS proxy.");
  }
}
