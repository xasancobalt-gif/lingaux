#!/usr/bin/env node
/**
 * LINGAUX cloud social autopilot. Free GitHub Actions + BrightBean Studio.
 * Commands:
 *    node scripts/lingaux-growth/autopilot.mjs dry-run [YYYY-MM-DD]
 *    node scripts/lingaux-growth/autopilot.mjs publish [YYYY-MM-DD]
 *    node scripts/lingaux-growth/autopilot.mjs monitor
 *
 * Posting is authorized only for the single allowlisted LINGAUX Instagram
 * account. No paid ads, comments, DMs, engagement bots or follower automation.
 */
import { readFile, stat } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
const { posts, startDateUTC } = JSON.parse(await readFile("marketing/brightbean/autopilot-calendar.json","utf8"));
const cmd = process.argv[2] || "dry-run";
if (!["dry-run", "publish", "monitor"].includes(cmd)) throw new Error("Allowed commands: dry-run, publish, monitor");

const now = new Date();
const today = process.argv[3] || now.toISOString().slice(0,10);
const start = new Date(startDateUTC + "T00:00:00Z");
function choose(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Invalid YYYY-MM-DD date");
  const day = new Date(date + "T00:00:00Z");
  if (day < start || !Number.isFinite(day.getTime())) throw new Error("Outside campaign starting date");
  const wd = day.getUTCDay();
  if (![1,3,5].includes(wd)) throw new Error("Posting is restricted to Monday / Wednesday / Friday");
  let count = 0;
  for (let d=new Date(start); d<=day; d.setUTCDate(d.getUTCDate()+1)) {
    if ([1,3,5].includes(d.getUTCDay())) count++;
  }
  const index = count-1;
  if (index >= posts.length) throw new Error("CONTENT_CALENDAR_EXHAUSTED: stop rather than repeat content; add reviewed topics");
  return {post:posts[index],index};
}
if (cmd === "monitor") {
  // Monitor is read-only and independent of the campaign day.
} else {
  const {index,post}=choose(today);
  console.log(JSON.stringify({event:"SELECTED_POST",date:today,index:idSafe(index),theme:post.theme,mode:cmd}));
}
function idSafe(x){return x} // lightweight logging helper

const key=(process.env.BRIGHTBEAN_API_KEY||"").trim();
function validKey() {return /^bb_studio_[A-Za-z0-9_-]{32,64}_[a-f0-9]{8}$/.test(key)}
const base="https://studio.brightbean.xyz/api/v1";
async function api(path, method="GET", body, idempotencyKey) {
  const headers={Authorization:"Bearer "+key,Accept:"application/json","User-Agent":"LINGAUX-autopilot/1.0"};
  if (idempotencyKey) headers["Idempotency-Key"]=idempotencyKey;
  const isForm=body instanceof FormData;
  if (body && !isForm) headers["Content-Type"]="application/json";
  const response=await fetch(base+path,{
    method,headers,body:body?(isForm?body:JSON.stringify(body)):undefined,
    redirect:"error",cache:"no-store",signal:AbortSignal.timeout(120000)
  });
  if (!response.ok) {
    // Intentionally no raw response body — may contain URLs / account data.
    throw new Error("BrightBean "+method+" "+path+" failed (HTTP "+response.status+")");
  }
  return response.json();
}
async function scope(required) {
  if (!validKey()) throw new Error("BRIGHTBEAN_API_KEY is missing or invalid format; stop safely");
  const [me,list]=await Promise.all([api("/me/"),api("/accounts/")]);
  if ((me.workspace_name||"").trim().toLowerCase()!=="lingaux") throw new Error("Not LINGAUX workspace");
  const matches=(list.accounts||[]).filter(a=>["instagram","instagram_login"].includes(a.platform)&&a.connection_status==="connected");
  if (matches.length!==1) throw new Error("Expected exactly one allowlisted connected Instagram account");
  const permissions=me.permissions||[];
  for(const perm of required) if (!permissions.includes(perm)) throw new Error("AUTOPILOT_PERMISSION_MISSING: "+perm);
  if (permissions.includes("reply_from_inbox") || permissions.includes("use_inbox"))
    throw new Error("Unexpected inbox permissions: issue a narrower publishing key");
  console.log("BrightBean workspace and one Instagram connection verified. Permissions:",required.join(","));
  return matches[0];
}
async function listRecent() {
  const response=await api("/mcp","POST",{jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"list_posts",arguments:{limit:75}}});
  if(response.error)throw new Error("BrightBean list_posts MCP error");
  const contents=response.result?.content||[];
  const payload=contents.find(x=>x.type==="text")?.text;
  if(!payload) throw new Error("BrightBean list_posts returned empty MCP payload");
  const parsed=JSON.parse(payload);
  if(!Array.isArray(parsed.posts))throw new Error("Unexpected list_posts MCP shape");
  return parsed.posts;
}
async function monitor(){
  await scope(["create_posts"]);
  const found=await listRecent();
  const tracked=found.filter(p=>p.caption?.includes("utm_campaign=autopilot_2026"));
  const statuses=tracked.map(x=>({id:x.id,status:x.status,createdAt:x.created_at,
    children:(x.platform_posts||[]).map(y=>({status:y.status,error:!!y.publish_error}))}));
  const returnedStatusCounts={};
  for(const p of found){
    const status=typeof p.status==="string"?p.status:"unknown";
    returnedStatusCounts[status]=(returnedStatusCounts[status]||0)+1;
  }
  console.log("MONITOR",JSON.stringify({
    returnedRecent:found.length,
    campaignTracked:tracked.length,
    unmatchedRecent:Math.max(0,found.length-tracked.length),
    returnedStatusCounts,
    trackedPosts:statuses.slice(0,12)
  }));
  const cutoff=Date.now()-6*60*60*1000;
  const failed=tracked.filter(x=>(x.platform_posts||[]).some(y=>y.status==="failed"||y.publish_error));
  const stuck=tracked.filter(x=> (x.platform_posts||[]).some(y=>
    y.status==="scheduled" && y.scheduled_at && Date.parse(y.scheduled_at)<cutoff));
  if(failed.length||stuck.length)throw new Error("PUBLICATION_RECONCILIATION_FAILED: failures="+failed.length+" overdue="+stuck.length);
}
async function publish(){
  const {index,post}=choose(today);
  const ig=await scope(["create_posts","upload_media","publish_directly"]);
  const campaignSlot="lingaux-autopilot-"+today+"-"+post.id;
  const recent=await listRecent(); // fail closed if we cannot check for duplicates
  if(recent.some(p=>p.caption?.includes("utm_content="+String(index+1).padStart(2,"0")) &&
    p.caption?.includes("utm_campaign=autopilot_2026"))) {
      console.log("SKIP_ALREADY_EXISTS: campaign's content entry is already in BrightBean");
      return;
  }
  const video=join(process.env.RUNNER_TEMP || "tmp", "lingaux-autopilot-"+post.id+".mp4");
  const proc=spawnSync("python3",["scripts/lingaux-growth/render_reel.py",
    "--index",String(index),"--output",video],{stdio:"inherit",timeout:240000});
  if(proc.status!==0)throw new Error("Video rendering failed — no publish action");
  const info=await stat(video);
  if(info.size<100_000||info.size>30_000_000)throw new Error("Rendered video size invalid");
  const bytes=await readFile(video);
  const form=new FormData();
  form.append("file",new Blob([bytes],{type:"video/mp4"}),post.id+".mp4");
  form.append("title","LINGAUX: "+post.theme);
  form.append("alt_text",post.slides[0].headline);
  form.append("tags","LINGAUX,organic-speaking");
  const media=await api("/media/","POST",form,campaignSlot+"-media");
  if(media.media_type!=="video" || !media.id)throw new Error("Uploaded media type/id unexpected");
  console.log("MEDIA_UPLOADED_ID",media.id);
  let processed=null;
  for(let tries=0;tries<18;tries++){
    await new Promise(r=>setTimeout(r,10000));
    const result=await api("/media/"+encodeURIComponent(media.id));
    if(result.processing_status==="completed"){processed=result;break}
    if(result.processing_status==="failed")throw new Error("BrightBean media processing failed; no scheduled post");
  }
  if(!processed)throw new Error("MEDIA_PROCESSING_TIMEOUT; no scheduled post");
  if(processed.width<500||processed.height<800||processed.duration<15)
    throw new Error("Media metadata invalid (possible 0×0 bug); no scheduled post");
  const scheduledAt=new Date(Date.now()+45*60*1000).toISOString();
  const result=await api("/posts/","POST",{
    social_account_id:ig.id,caption:post.caption,title:post.theme,
    internal_notes:"LINGAUX organic autopilot. Video validated; user approved automated organic campaign. No paid promotion.",
    media_asset_ids:[media.id],action:"schedule",scheduled_at:scheduledAt,
    idempotency_key:campaignSlot+"-post"
  },campaignSlot+"-post");
  const child=result.platform_posts||[];
  if(!result.id || !child.some(c=>c.status==="scheduled"))throw new Error("POST_UNCONFIRMED: inspect BrightBean dashboard");
  console.log(JSON.stringify({event:"SCHEDULED",postId:result.id,mediaId:media.id,
    scheduledAt,assetSeconds:processed.duration,contents:post.id}));
}
try {
  if(cmd==="monitor")await monitor();
  else if(cmd==="publish")await publish();
  else {
    const {index,post}=choose(today);
    if(post.caption.length>2200||post.slides.length!==5)throw new Error("Content preflight failed");
    const filepath=join(process.env.RUNNER_TEMP || "tmp","lingaux-dryrun-"+post.id+".mp4");
    const result=spawnSync("python3",["scripts/lingaux-growth/render_reel.py",
      "--index",String(index),"--output",filepath],{stdio:"inherit",timeout:240000});
    if(result.status!==0)throw new Error("DRY_RUN_RENDER_FAILED");
    console.log(JSON.stringify({event:"DRY_RUN_OK",date:today,asset:filepath,noApiCalls:true}));
  }
} catch (error) {
  console.error("AUTOPILOT STOPPED SAFELY:",error instanceof Error?error.message:"unknown error");
  process.exitCode=1;
}
