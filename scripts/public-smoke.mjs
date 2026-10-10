#!/usr/bin/env node
// Non-destructive launch smoke test; no credentials, purchases, or AI requests.
// Usage: node scripts/public-smoke.mjs https://lingaux.online
const root = new URL(process.argv[2] || "https://lingaux.online").origin;
const checks = [
  { path: "/", status: 200 },
  { path: "/guide", status: 200 },
  { path: "/start", status: 200 },
  { path: "/reassess", status: 200 },
  { path: "/games", status: 200 },
  { path: "/api/products", status: 200 },
  { path: "/api/courses", status: 200 },
  { path: "/api/recordings", status: 401 },
  { path: "/api/profile", status: 401 },
  { path: "/api/admin/users", status: 401 },
  { path: "/api/review", status: 401 },
  { path: "/api/checkout/paypal/capture?token=NOT_A_REAL_ORDER", status: 303, redirect: "/?auth=signin" },
];

let failed = 0;
for (const { path, status, redirect } of checks) {
  const url = root + path;
  try {
    const response = await fetch(url, {
      method: "GET", redirect: "manual", cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const location = response.headers.get("location") || "";
    const locValid = !redirect || (location.startsWith(root) &&
      new URL(location).pathname === "/" && new URL(location).searchParams.get("auth") === "signin");
    const ok = response.status === status && locValid;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"} ${path} HTTP ${response.status}${redirect ? " redirect=" + (locValid ? "expected" : "unexpected") : ""}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${path} ${e instanceof Error ? e.name : "network_error"}`);
  }
}
console.log(`LINGAUX public smoke: ${checks.length-failed}/${checks.length} passed`);
if (failed) process.exitCode = 1;
