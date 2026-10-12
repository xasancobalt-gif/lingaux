#!/usr/bin/env node
/**
 * LINGAUX -> BrightBean Studio, approval-only pilot.
 * --preview : local/Actions safe preview; needs no API key
 * --check   : read-only validation; needs BRIGHTBEAN_API_KEY
 * --draft   : creates ONE unscheduled Instagram text draft; needs BRIGHTBEAN_API_KEY
 *
 * Deliberately NO --publish or --schedule implementation. Use a workspace-scoped
 * BrightBean API key allowed ONLY create_posts on LINGAUX Instagram.
 */
import { readFile } from "node:fs/promises";

const choice = process.argv[2] || "--preview";
const allowed = new Set(["--preview", "--check", "--draft"]);
if (!allowed.has(choice)) {
  console.error("Usage: node scripts/brightbean-draft.mjs --preview|--check|--draft");
  process.exit(2);
}
const planned = JSON.parse(await readFile(new URL("../marketing/brightbean/drafts/ig-reel-01.json", import.meta.url), "utf8"));
const trimmed = planned.caption?.trim();
if (!trimmed || trimmed.length > 2000) throw new Error("Draft caption must be 1-2000 characters.");
if (choice === "--preview") {
  console.log("Approved channel target: Instagram only.");
  console.log("Brand/workspace guard: LINGAUX (case-insensitive).");
  console.log("Campaign:", planned.campaignId);
  console.log("Draft body preview:\n" + trimmed);
  console.log("ACTION=preview; nothing sent to BrightBean.");
  process.exit(0);
}
const rawKey = process.env.BRIGHTBEAN_API_KEY || "";
const key = rawKey.trim();
if (!key) {
  console.error("BRIGHTBEAN_API_KEY is empty or absent. Set it in GitHub repository Actions secrets.");
  process.exit(2);
}
if (!/^bb_studio_[A-Za-z0-9_-]{32,64}_[a-f0-9]{8}$/.test(key)) {
  console.error("BRIGHTBEAN_API_KEY is present but is not a BrightBean bearer token (expected bb_studio_ prefix and token format).");
  console.error("Replace the Actions secret with the ONE-TIME plaintext API key, not the key name, ID, screenshot or masked value. Do not share it in chat.");
  process.exit(2);
}
const base = "https://studio.brightbean.xyz/api/v1";
async function request(path, method="GET", body) {
  const response = await fetch(base + path, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      Accept: "application/json",
      "Content-Type": "application/json",
      "User-Agent": "LINGAUX-approved-drafts/1.0",
      ...(body ? { "Idempotency-Key": planned.campaignId } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`${method} ${path} returned HTTP ${response.status}; no secret or response body logged`);
  return response.json();
}
try {
  const [me, accountList] = await Promise.all([request("/me/"), request("/accounts/")]);
  if ((me.workspace_name || "").trim().toLowerCase() !== "lingaux") {
    throw new Error("API key is not scoped to the LINGAUX workspace.");
  }
  const accounts = Array.isArray(accountList.accounts) ? accountList.accounts : [];
  const instagram = accounts.filter(a =>
    (a.platform === "instagram" || a.platform === "instagram_login") && a.connection_status === "connected");
  if (instagram.length !== 1) {
    throw new Error(`Expected precisely one authorized connected Instagram account; got ${instagram.length}. Reissue a narrower key or inspect Connections.`);
  }
  if (!Array.isArray(me.permissions) || !me.permissions.includes("create_posts")) {
    throw new Error("BrightBean API key lacks create_posts; configure a draft-only key.");
  }
  if (me.permissions.includes("publish_directly") || me.permissions.includes("reply_from_inbox")) {
    throw new Error("Unsafe key permissions detected. Remove publish_directly and reply_from_inbox first.");
  }
  const ig = instagram[0];
  if (ig.requires_media !== true) throw new Error("Unexpected Instagram platform capabilities; stop to verify API.");
  if (trimmed.length > Number(ig.char_limit ?? 2200)) throw new Error("Draft caption exceeds Instagram character limit.");
  console.log("BrightBean API: authenticated; workspace LINGAUX verified.");
  console.log("Instagram: exactly one connected account allowed.");
  console.log("Permissions: draft-only; publishing and reply permissions absent.");
  if (choice === "--check") {
    console.log("MODE=check; no draft, scheduled post or public publication created.");
    process.exit(0);
  }
  const result = await request("/posts/", "POST", {
    social_account_id: ig.id,
    caption: trimmed,
    title: "The 3-second freeze — LINGAUX",
    internal_notes: "CREATIVE DRAFT ONLY. Reel script and licensed portrait video must be produced, attached, reviewed and explicitly approved before scheduling. No automatic publishing.",
    media_asset_ids: [],
    action: "draft",
    idempotency_key: planned.campaignId,
  });
  // Return only non-sensitive post identifier/status, not account metadata.
  console.log("BrightBean draft creation: accepted.");
  console.log("Draft post ID:", typeof result.id === "string" ? result.id : "see BrightBean drafts");
  console.log("STATE=DRAFT; not scheduled and not published.");
} catch (error) {
  // Avoid server response bodies which might contain account details or secrets.
  console.error("BrightBean pilot stopped safely:", error instanceof Error ? error.message : "unknown error");
  process.exitCode = 1;
}
