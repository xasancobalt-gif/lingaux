// Low-cost, per-instance friction limiter for non-billable endpoints.
// This is NOT a distributed quota or a substitute for edge/WAF protections.
// Use database-backed accounting on payment, OTP and AI cost-sensitive actions.
type Window = { timestamps: number[]; windowMs: number; lastSeen: number };
const buckets = new Map<string, Window>();
let checks = 0;

export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (!key || !Number.isInteger(max) || max < 1 || !Number.isFinite(windowMs) || windowMs <= 0) return false;

  // Remove inactive keys on a bounded schedule so random attacker IDs cannot
  // make a warm serverless function retain a growing map indefinitely.
  if (++checks % 256 === 0 || buckets.size > 5000) {
    for (const [id, window] of buckets) {
      if (window.lastSeen + window.windowMs <= now) buckets.delete(id);
    }
  }

  const id = key.slice(0, 350);
  const old = buckets.get(id);
  const timestamps = old && old.windowMs === windowMs
    ? old.timestamps.filter(time => now - time < windowMs)
    : [];
  const allowed = timestamps.length < max;
  if (allowed) timestamps.push(now);
  buckets.set(id, { timestamps, windowMs, lastSeen: now });
  return allowed;
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}
