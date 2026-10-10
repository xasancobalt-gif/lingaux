#!/usr/bin/env node
// LINGAUX BrightBean read-only connectivity check (no posts, no key output).
// Usage: BRIGHTBEAN_API_KEY=... node scripts/brightbean-check.mjs
// Do not put API keys in git, CLI arguments, logs, chat or screenshots.
const key = process.env.BRIGHTBEAN_API_KEY;
if (!key || !key.startsWith("bb_studio_")) {
  console.error("BRIGHTBEAN_API_KEY must be set privately to a workspace-scoped Studio API key.");
  process.exit(2);
}
const api = "https://studio.brightbean.xyz/api/v1";
async function read(path) {
  const response = await fetch(api + path, {
    headers: {
      "Authorization": `Bearer ${key}`,
      "User-Agent": "LINGAUX-growth-pilot/1.0",
      "Accept": "application/json",
    },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`BrightBean ${path} returned HTTP ${response.status}`);
  }
  return response.json();
}
try {
  const me = await read("/me");
  const accounts = await read("/accounts");
  const accessible = Array.isArray(accounts)
    ? accounts
    : Array.isArray(accounts.items)
      ? accounts.items
      : Array.isArray(accounts.results)
        ? accounts.results
        : null;
  if (accessible === null) throw new Error("Unexpected accounts response; inspect API version before proceeding.");
  console.log("BrightBean API authentication: OK");
  console.log("Workspace metadata returned:", !!me && typeof me === "object");
  console.log("Accessible social accounts:", accessible.length);
  console.log("Mode: READ ONLY. Nothing was drafted, scheduled or published.");
} catch (error) {
  // Do not print response bodies that may include PII or access tokens.
  console.error("BrightBean connection check failed:", error instanceof Error ? error.message : "unknown error");
  process.exitCode = 1;
}
