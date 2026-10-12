import assert from "node:assert/strict";
import { effectiveAccessTier, entitlementsFor, hasAtLeast } from "../src/lib/plans";

const now = Date.UTC(2026, 9, 10, 10, 0, 0);
const future = new Date(now + 3600_000), past = new Date(now - 3600_000);
const examples = [
  ["free", null, false, "free"],
  ["plus", future, false, "plus"],
  ["plus", past, false, "free"],
  ["pro", past, true, "lifetime"],
  ["pro_max", past, true, "lifetime"],
  ["pro_max", future, true, "pro_max"],
  ["lifetime", past, true, "lifetime"],
  ["pro", null, false, "pro"], // manually granted tier without an expiry
  ["plus", new Date(now), false, "free"], // exact expiry is not active
] as const;
let count = 0;
for (const [plan, expiry, lifetime, expected] of examples) {
  assert.equal(effectiveAccessTier(plan, expiry, lifetime, now), expected);
  count++;
}
const expired = effectiveAccessTier("pro", past, false, now);
assert.equal(entitlementsFor(expired).historyDays, 7);
assert.equal(entitlementsFor(expired).tripleScansPerMonth, 2);
assert.equal(hasAtLeast(expired, "plus"), false);
assert.equal(entitlementsFor(effectiveAccessTier("pro_max", past, true, now)).tripleScansPerMonth, 30);
console.log(`LINGAUX effective subscription access: ${count + 4} assertions passed`);
