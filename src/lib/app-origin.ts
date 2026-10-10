/**
 * Canonical return origin for payment gateways and auth redirects.
 * Never construct gateway callback/return URLs from untrusted Host/Origin headers.
 */
export function appOrigin(): string {
  const fallback = process.env.NODE_ENV === "production"
    ? "https://lingaux.online"
    : "http://localhost:3000";
  const configured = process.env.AUTH_URL || process.env.NEXTAUTH_URL;
  if (!configured) return fallback;
  try {
    const parsed = new URL(configured);
    if (parsed.username || parsed.password || parsed.search || parsed.hash) return fallback;
    if (parsed.protocol === "https:") return parsed.origin;
    if (process.env.NODE_ENV !== "production" &&
        parsed.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(parsed.hostname)) return parsed.origin;
  } catch {
    // Invalid configuration cannot turn a payment redirect into an open redirect.
  }
  return fallback;
}
