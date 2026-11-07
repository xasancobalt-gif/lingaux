"use client";
import { useState, useEffect, useRef } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import Link from "next/link";
import { CharacterStudio, CharacterCommunity, CharacterLeaderboard, CharacterPractice } from "@/components/Characters3D";
import { SimulationCoach } from "@/components/SimulationCoach";
import AcademySprintCard from "@/components/AcademySprintCard";
import { PublicLanding } from "@/components/PublicLanding";
import { PLAN_PRICING, PLAN_ENTITLEMENTS, normalizeAccessTier, hasAtLeast, maxCoinsForSubscription } from "@/lib/plans";
import { ANALYTICS_EVENTS, captureProductEvent } from "@/lib/analytics";
import { deriveTrainingPriority } from "@/lib/adaptive-training";

const tabs = [
  { id: "dashboard", label: "Dashboard", icon: "◈" },
  { id: "studio", label: "Studio", icon: "◎" },
  { id: "review", label: "Review", icon: "◉" },
  { id: "practice", label: "Practice", icon: "⬢" },
  { id: "academy", label: "Academy", icon: "⬣" },
  { id: "community", label: "Community", icon: "⬔" },
  { id: "messages", label: "Messages", icon: "✉" },
  { id: "profile", label: "Profile", icon: "◐" },
];

const topics = [
  // Career & interviews
  "Explain why communication is the #1 career skill",
  "Pitch yourself for your dream job in 60 seconds",
  "Describe a failure and what it taught you",
  "Convince me to wake up at 5am",
  "Sell me your favorite app in 45 seconds",
  "Explain your biggest win this year in 3 points",
  "Pitch a 10% budget increase to a skeptical CFO",
  "Tell me about a time you handled two deadlines at once",
  "Explain what you do to a 10-year-old",
  "Defend working from home to a hybrid-skeptic manager",
  "Pitch yourself as the fix for our biggest team problem",
  "Explain why you deserve a promotion",
  "Walk me through how you'd learn a new skill in 30 days",
  "Tell me about a colleague who changed how you work",
  // Social & confidence
  "Tell a story about a time you were underestimated",
  "Convince me that small talk is a superpower",
  "Describe your best friend without naming them",
  "Tell me the most useful compliment you ever received",
  "Explain why rejection is a numbers game",
  "Talk me through your ideal Sunday, hour by hour",
  "Convince a stranger to join you for coffee",
  "Describe a moment you almost quit — and didn't",
  "Tell me about the last thing that made you laugh out loud",
  "Explain a hobby of yours like it's a business",
  "Tell a story about the bravest thing you've seen someone do",
  "Convince me that being awkward is charming",
  // Creator & voice
  "Pitch a YouTube video idea in 60 seconds",
  "Hook me on a topic in 3 seconds flat",
  "Explain why most creators fail in the first month",
  "Describe the last thing you learned from a podcast",
  "Pitch a reel about your morning routine",
  "Tell me a story in exactly 30 seconds",
  "Explain something everyone believes that's wrong",
  "Review the last movie or show you watched in 60 seconds",
  "Pitch your personal brand in one breath",
  "Describe the sound of your city",
  "Tell me the story behind your favorite photo",
  "Explain why storytelling beats data — then prove it with one",
  // Leadership & meetings
  "Give a 30-second update on your current work",
  "Disagree with me politely about something you care about",
  "Explain how you'd turn around a demotivated teammate",
  "Deliver bad news with empathy — a project is delayed a month",
  "Pitch a controversial idea to a room that will resist it",
  "Explain a decision you made without complete information",
  "Tell me about a leader you admire — and one trait you'd steal",
  "Ask me three questions that make me think",
  "Explain how you'd say no with an alternative",
  "Summarize your week like a CEO is listening",
  "Tell me the hardest feedback you ever gave",
];

export default function LINGAUX() {
  const { data: session, status } = useSession();
  const sessionTier = normalizeAccessTier((session?.user as any)?.plan);
  const hasPlus = hasAtLeast(sessionTier, "plus");
  const isPro = hasAtLeast(sessionTier, "pro");
  const planEntitlements = PLAN_ENTITLEMENTS[sessionTier];
  const tierLabel = sessionTier === "pro_max" ? "PRO MAX" : sessionTier === "lifetime" ? "LIFETIME" : sessionTier.toUpperCase();
  const [active, setActive] = useState("dashboard");
  useEffect(()=>{
    if(status === "loading") return;
    captureProductEvent(ANALYTICS_EVENTS.productAreaViewed, { area: active, plan: sessionTier, authenticated: status === "authenticated" });
  },[active, sessionTier, status]);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<"signin"|"signup"|"otp">("signup");
  const [showPaywall, setShowPaywall] = useState(false);
  const [paywallSource, setPaywallSource] = useState("pro");
  const [recording, setRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [reviewTab, setReviewTab] = useState<"audio"|"video"|"transcript">("audio");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [need2FA, setNeed2FA] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [toast, setToast] = useState<string|null>(null);
  // OAuth buttons actually configured server-side (never show dead providers)
  const [authProviders, setAuthProviders] = useState<string[]>(["credentials"]);
  useEffect(()=>{
    fetch("/api/auth/providers").then(r=>r.json()).then(j=>setAuthProviders(Object.keys(j || {}))).catch(()=>{});
  },[]);
  // Email OTP (passwordless via Gmail code)
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [showPw, setShowPw] = useState(false);
  // Peer-to-peer practice (3 min/day free, Pro unlimited + chat)
  const [peer, setPeer] = useState<any|null>(null);
  const [peerBusy, setPeerBusy] = useState(false);
  const [peerInput, setPeerInput] = useState("");
  // Phone for India payment receipts (PayU requires it)
  const [payPhone, setPayPhone] = useState("");
  // Paywall selection: feature tier and billing period are separate concepts.
  const [selectedTier, setSelectedTier] = useState<"plus"|"pro"|"pro_max"|"lifetime">("pro");
  const [selectedBilling, setSelectedBilling] = useState<"monthly"|"annual">("annual");
  // Referral coins may cover up to 50% on supported INR gateways.
  const [useCoinsToggle, setUseCoinsToggle] = useState(false);
  // Profile editing + completion
  const [profileData, setProfileData] = useState<any|null>(null);
  const [profileEdit, setProfileEdit] = useState(false);
  const [pfName, setPfName] = useState("");
  const [pfPhone, setPfPhone] = useState("");
  const [pfBirth, setPfBirth] = useState("");
  const [pfAddress, setPfAddress] = useState("");
  const [avatarBusy, setAvatarBusy] = useState(false);
  // Academy lesson viewer
  const [openCourse, setOpenCourse] = useState<any|null>(null);
  const [openLesson, setOpenLesson] = useState<any|null>(null);
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const loadLesson = async (l:any) => {
    setOpenLesson(null); setLessonLoading(true);
    try{
      const r = await fetch(`/api/courses/lesson?lessonId=${l.id}`);
      const j = await r.json();
      if(!r.ok){
        if(j.code==="PAYWALL"){ triggerPaywall("academy-lesson"); return; }
        setToast(j.error||"Failed to load lesson"); setTimeout(()=>setToast(null),2500); return;
      }
      setOpenLesson(j.lesson);
    }catch{ setToast("Failed to load lesson"); setTimeout(()=>setToast(null),2500); }
    finally{ setLessonLoading(false); }
  };

  const speakLesson = (text: string) => {
    try{
      const synth = window.speechSynthesis;
      if(!synth){ setToast("Audio not supported in this browser"); setTimeout(()=>setToast(null),2500); return; }
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.95; u.lang = "en-US";
      u.onend = ()=>setSpeaking(false);
      u.onerror = ()=>setSpeaking(false);
      synth.speak(u);
      setSpeaking(true);
    }catch{ setToast("Audio not supported"); setTimeout(()=>setToast(null),2500); }
  };
  const stopSpeak = () => { try{ window.speechSynthesis?.cancel(); }catch{} setSpeaking(false); };

  // Profile + subscription tier load (once authenticated)
  useEffect(()=>{
    if(status!=="authenticated") return;
    fetch("/api/profile").then(r=>r.json()).then(j=>{
      setProfileData(j.profile||null);
      if(j.profile){
        setPfName(j.profile.name||"");
        setPfPhone(j.profile.phone||"");
        setPfBirth(j.profile.birthDate? String(j.profile.birthDate).slice(0,10):"");
        setPfAddress(j.profile.address||"");
      }
    }).catch(()=>{});
    fetch("/api/subscription").then(r=>r.json()).then(()=>{}).catch(()=>{});
  },[status]);

  const saveProfile = async () => {
    setAvatarBusy(true);
    try{
      const res = await fetch("/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:pfName, phone:pfPhone, birthDate:pfBirth, address:pfAddress})});
      const j = await res.json();
      if(!res.ok) throw new Error(j.error||"Save failed");
      setProfileEdit(false);
      setToast("Profile saved ✓"); setTimeout(()=>setToast(null),2000);
      setTimeout(()=>window.location.reload(),900);
    }catch(e:any){ setToast(e.message||"Save failed"); setTimeout(()=>setToast(null),3000); }
    finally{ setAvatarBusy(false); }
  };

  const uploadAvatar = async (file: File) => {
    setAvatarBusy(true);
    try{
      const fd = new FormData(); fd.append("file", file);
      const res = await fetch("/api/profile/avatar",{method:"POST",body:fd});
      const j = await res.json();
      if(!res.ok) throw new Error(j.error||"Upload failed");
      setToast("Picture updated ✓"); setTimeout(()=>setToast(null),2000);
      setTimeout(()=>window.location.reload(),900);
    }catch(e:any){ setToast(e.message||"Upload failed"); setTimeout(()=>setToast(null),3000); }
    finally{ setAvatarBusy(false); }
  };

  const toggleReminders = async () => {
    const next = profileData?.reminderOptIn === false; // currently OFF -> turn ON
    setAvatarBusy(true);
    try{
      const res = await fetch("/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({reminderOptIn: next})});
      const j = await res.json();
      if(!res.ok) throw new Error(j.error||"Failed");
      setProfileData((p:any)=> p ? {...p, reminderOptIn: next} : p);
      setToast(next ? "Reminders on — review + streak nudges daily" : "Reminders off");
    }catch(e:any){ setToast(e.message||"Failed"); }
    setTimeout(()=>setToast(null),2500);
    setAvatarBusy(false);
  };

  // First-signup guided tour — walks through every tab + feature once per browser.
  const [tourStep, setTourStep] = useState<number|null>(null);
  const TOUR = [
    { tab: "dashboard", icon: "◈", title: "Your Dashboard", text: "Streak, XP, wallet and progress at a glance. Today's drill + your latest AI feedback live here." },
    { tab: "studio", icon: "◎", title: "Studio — record", text: "Record 5-minute impromptu talks. Pick from 50 topics, choose your frame (16:9 / 9:16 / fill), and get a live on-device transcript + instant LOCAL SCAN (fillers, pace) in Chrome/Edge." },
    { tab: "review", icon: "◉", title: "Review — Triple-Scan", text: "Your private recording provides playback and a transcript-based language review. Pace and fillers are text-derived estimates; eye contact and vocal clarity are not automatically scored. Feedback unlocks after the 24h reflection gap." },
    { tab: "practice", icon: "⬢", title: "Practice — Dojo", text: "This week's drill with 3 takes, your real 30-day calendar, and Practice Together: 3 min/day Free, 15 min/day Plus, unlimited + chat on Pro and above." },
    { tab: "academy", icon: "⬣", title: "Academy — courses", text: "6 courses, 42 full lessons — each with examples, common mistakes, steal-able scripts + narrated audio. The 30-Day Game Plan is completely free." },
    { tab: "community", icon: "⬔", title: "Community", text: "Standard Community is open to signed-in learners. Share progress, learn from peers, and join advanced Pro groups/events as they launch." },
    { tab: "profile", icon: "◐", title: "Profile & settings", text: "Edit your profile (completion ring), manage billing + coins, toggle email reminders, 2FA, and sign out everywhere." },
  ];
  const endTour = () => {
    try { localStorage.setItem("lingaux_tour_done", "1"); } catch {}
    setTourStep(null);
  };
  useEffect(()=>{
    if(status!=="authenticated") return;
    try{
      if(!localStorage.getItem("lingaux_tour_done")) setTourStep(0);
    }catch{}
  },[status]);

  // Peer polling: refresh status every 3s while on the Practice tab
  useEffect(()=>{
    if(active!=="practice" || status!=="authenticated") return;
    let alive = true;
    const tick = async () => {
      try{ const r = await fetch("/api/peer/status"); if(r.ok){ const j = await r.json(); if(alive) setPeer(j); } }catch{}
    };
    tick();
    const iv = setInterval(tick, 3000);
    return ()=>{ alive = false; clearInterval(iv); };
  },[active, status]);

  const joinPeer = async () => {
    setPeerBusy(true);
    try{
      const r = await fetch("/api/peer/join",{method:"POST"});
      const j = await r.json();
      if(!r.ok){ setToast(j.error||"Could not join"); setTimeout(()=>setToast(null),2500); return; }
      const s = await fetch("/api/peer/status").then(x=>x.json()).catch(()=>null);
      setPeer(s);
      if(j.matched) setToast(`Matched with ${j.partner?.name || "a peer"} — say hi!`); setTimeout(()=>setToast(null),2500);
    }catch{ setToast("Could not join — try again"); setTimeout(()=>setToast(null),2500); }
    finally{ setPeerBusy(false); }
  };

  const leavePeer = async () => {
    setPeerBusy(true);
    try{ await fetch("/api/peer/leave",{method:"POST"}); }catch{}
    setPeer((p:any)=> p ? {...p, state:"idle"} : p);
    setPeerBusy(false);
  };

  const sendPeerMsg = async () => {
    const t = peerInput.trim();
    if(!t || !peer?.sessionId) return;
    setPeerInput("");
    try{
      const r = await fetch("/api/peer/message",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:peer.sessionId, text:t})});
      const j = await r.json();
      if(!r.ok){
        if(j.code==="PAYWALL"){ triggerPaywall("peer-chat"); return; }
        setToast(j.error||"Failed"); setTimeout(()=>setToast(null),2500); return;
      }
      setPeer((p:any)=> p ? {...p, messages:[...(p.messages||[]), j.message]} : p);
    }catch{ setToast("Failed to send"); setTimeout(()=>setToast(null),2500); }
  };
  const [topic, setTopic] = useState(topics[0]);
  // No fake demo state: fresh accounts start with zero recordings and no lock.
  // Real values load from /api/recordings once authenticated (see effect below).
  const [hasRecorded, setHasRecorded] = useState(false);
  const [lockHours, setLockHours] = useState(0);
  const [apiStatus, setApiStatus] = useState<string>("Ready to record. AI feedback depends on successful processing.");
  // Live camera
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoWrapRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<"16/9"|"9/16"|"fill">("16/9");
  const mediaRecorderRef = useRef<MediaRecorder|null>(null);
  const [stream, setStream] = useState<MediaStream|null>(null);
  const [cameraError, setCameraError] = useState<string|null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob|null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string|null>(null);
  const [transcript, setTranscript] = useState<string|null>(null);
  // On-device scan: fillers/pace/words computed in-browser from the live transcript
  const [localScan, setLocalScan] = useState<{words:number;fillers:number;wpm:number;tip:string}|null>(null);
  const [latestRecordings, setLatestRecordings] = useState<any[]>([]);
  const [realReview, setRealReview] = useState<any|null>(null);
  const [reviewRetryBusy, setReviewRetryBusy] = useState(false);
  // Real per-user data (never hardcoded): own recordings, leaderboard, community feed
  const [myRecordings, setMyRecordings] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [feed, setFeed] = useState<any[]>([]);
  // ---- Derived real user stats (0/— when fresh, never fake) ----
  const myXp = (session?.user as any)?.xp || 0;
  const myLevel = (session?.user as any)?.level || 1;
  const myStreak = (session?.user as any)?.streak || 0;
  const myName = session?.user?.name || session?.user?.email?.split("@")[0] || "You";
  const avatarOf = (name?: string|null)=>{ const c = ((name||"L")[0]||"L").toUpperCase(); return c; };
  const scoredReviews = myRecordings.map(r=>r.review?.overallScore).filter((s:any)=>typeof s==="number");
  const avgScore = scoredReviews.length ? scoredReviews.reduce((a:number,b:number)=>a+b,0)/scoredReviews.length : null;
  // Real practice data (never fake): derives from actual recordings
  const firstRec = myRecordings.length ? myRecordings[myRecordings.length-1] : null;
  const practiceDayNo = firstRec ? Math.min(30, Math.floor((Date.now() - new Date(firstRec.recordedAt).getTime())/86400000) + 1) : 0;
  const currentWeekNo = firstRec ? Math.min(4, Math.floor((Date.now() - new Date(firstRec.recordedAt).getTime())/(7*86400000)) + 1) : 1;
  const weekFocus = ["Fillers — the Pause Drill", "Pace — the 130-160 band", "Body — eyes + gestures", "Full mock vs Day 1"];
  const trainingPriority = deriveTrainingPriority(realReview, currentWeekNo);
  const activeDaySet = new Set(myRecordings.map((r:any)=>{
    if(!firstRec) return -1;
    const d = Math.floor((new Date(r.recordedAt).getTime() - new Date(firstRec.recordedAt).getTime())/86400000) + 1;
    return d >= 1 && d <= 30 ? d : -1;
  }).filter((d:number)=>d>=1));
  const todayRecSec = myRecordings.filter((r:any)=> new Date(r.recordedAt).toDateString() === new Date().toDateString()).reduce((a:number,r:any)=>a+(r.duration||0),0);
  // Legacy demo records, if any, must remain labeled as previews. Live scans
  // now fail honestly when real transcription or AI analysis is unavailable.
  const mockScan = !!(realReview && String(latestRecordings[0]?.transcript || "").includes("demo preview"));
  const totalSecs = myRecordings.reduce((a:number,r:any)=>a+(r.duration||0),0);
  const speakTime = totalSecs>=3600 ? `${Math.floor(totalSecs/3600)}h ${Math.round((totalSecs%3600)/60)}m` : `${Math.round(totalSecs/60)}m`;
  const myEntry = leaderboard.find((e:any)=>e.id===(session?.user as any)?.id);
  const planDay = myRecordings.length===0 ? 0 : Math.min(myRecordings.length, 30);
  const planPct = Math.round(Math.min(myRecordings.length,30)/30*100);
  // Refer & Earn
  const [refCode, setRefCode] = useState<string|null>(null);
  const [refLink, setRefLink] = useState<string|null>(null);
  const [refCoins, setRefCoins] = useState<number>(0);
  const [refCount, setRefCount] = useState<number>(0);
  // Academy courses (real DB)
  const [courses, setCourses] = useState<any[]>([]);

  useEffect(()=>{
    if(!recording) return;
    const id = setInterval(()=> setRecordTime(s=> s+1),1000);
    return ()=> clearInterval(id);
  },[recording]);

  useEffect(()=>{
    if(hasRecorded && lockHours>0){
      const id=setInterval(()=> setLockHours(h=> Math.max(0, h-1)), 8000);
      return ()=> clearInterval(id);
    }
  },[hasRecorded, lockHours]);

  const triggerPaywall = (src:string)=>{
    setPaywallSource(src);
    setShowPaywall(true);
  };

  // ===== Real Backend Helpers =====
  const handleRegister = async () => {
    setAuthLoading(true);
    try {
      const ref = localStorage.getItem("lingaux_ref") || undefined;
      const res = await fetch("/api/auth/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name || "LINGAUX User", email, password, track: "career", refCode: ref }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Register failed");
      setToast("Account created! Now sign in below");
      setAuthMode("signin");
    } catch (e:any) {
      if(/already registered/i.test(e.message || "")){ setAuthMode("signin"); setToast("Account exists — sign in below"); }
      else setToast(e.message);
      setTimeout(()=>setToast(null),3000);
    }
    finally { setAuthLoading(false); }
  };

  const handleCredentialsLogin = async () => {
    setAuthLoading(true);
    const payload:any = { email, password, redirect: false };
    if(need2FA && twoFactorCode) payload.token = twoFactorCode;
    try {
      const res = await signIn("credentials", payload) as any;
      if (res?.error) {
        if(typeof res.error === "object" && res.error !== null){
          const e:any = res.error;
          if(e.code === "2FA_REQUIRED"){ setNeed2FA(true); setToast("2FA required — enter 6-digit code from Authenticator"); setTimeout(()=>setToast(null),3000); return; }
          if(e.code === "TOO_MANY_ATTEMPTS"){ setToast("Too many attempts — locked for 15 minutes. Try the OTP tab or reset your password."); setTimeout(()=>setToast(null),5000); return; }
          if(e.code === "INVALID_2FA"){ setToast("Invalid 2FA code — try again"); setTimeout(()=>setToast(null),2500); return; }
          if(e.code === "AUTH_DB_ERROR"){ setToast("Database unreachable — check DATABASE_URL/DIRECT_URL on Vercel (db.… is not reachable from Vercel) and that you ran the SQL in Supabase"); setTimeout(()=>setToast(null),5000); return; }
          if(e.code === "CREDENTIALS") { setToast("Invalid email or password"); setTimeout(()=>setToast(null),2500); return; }
          setToast(e.message || "Sign in failed"); setTimeout(()=>setToast(null),3000); return;
        }
        if(res.error.includes("TOO_MANY_ATTEMPTS")){
          setToast("Too many attempts — locked for 15 minutes. Try the OTP tab or reset your password."); setTimeout(()=>setToast(null),5000); return;
        }
        if(res.error.includes("2FA_REQUIRED")){
          setNeed2FA(true);
          setToast("2FA required — enter 6-digit code from Authenticator");
          setTimeout(()=>setToast(null),3000);
          return;
        }
        if(res.error.includes("INVALID_2FA")){
          setToast("Invalid 2FA code — try again");
          setTimeout(()=>setToast(null),2500);
          return;
        }
        if(res.error.includes("AUTH_DB_ERROR")){
          setToast("Database unreachable — check DATABASE_URL/DIRECT_URL (prod) & run Supabase SQL");
          setTimeout(()=>setToast(null),5000);
          return;
        }
        if(res.error.includes("CREDENTIALS")){
          setToast("Invalid email or password"); setTimeout(()=>setToast(null),2500); return;
        }
        setToast("Invalid email or password"); setTimeout(()=>setToast(null),2500);
      }
      else { setShowAuth(false); setNeed2FA(false); setTwoFactorCode(""); setToast("Signed in — streak intact 🔥"); setTimeout(()=>setToast(null),2000); setTimeout(()=>{ if(loginRedirect){ window.location.href = loginRedirect; } else { window.location.reload(); } },900); }
    } catch (e:any) {
      const msg = (e?.message || "") as string;
      if(/database|connect|ECONNREFUSED|reach/i.test(msg) || /AUTH_DB_ERROR/.test(msg)){
        setToast("Database unreachable — set DATABASE_URL + DIRECT_URL (pooler :6543) in Vercel, and run the SQL you pasted in Supabase. Open /api/debug/auth"); setTimeout(()=>setToast(null),5500);
      } else {
        setToast(msg || "Sign in failed — network/CSRF error. Try again."); setTimeout(()=>setToast(null),3500);
      }
    } finally { setAuthLoading(false); }
  };

  const handleOtpRequest = async () => {
    if(!email.includes("@")){ setToast("Enter your email first"); setTimeout(()=>setToast(null),2500); return; }
    setAuthLoading(true);
    try{
      const res = await fetch("/api/auth/otp/request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});
      if(!res.ok){ const j = await res.json().catch(()=>({} as any)); throw new Error((j as any).error || "Could not send code"); }
      setOtpSent(true);
      setToast("Code sent — check your inbox"); setTimeout(()=>setToast(null),2500);
    }catch(e:any){ setToast(e.message || "Could not send code"); setTimeout(()=>setToast(null),3000); }
    finally{ setAuthLoading(false); }
  };

  const handleOtpVerify = async () => {
    if(otpCode.trim().length!==6){ setToast("Enter the 6-digit code"); setTimeout(()=>setToast(null),2500); return; }
    setAuthLoading(true);
    try{
      const res = await signIn("otp",{email, code:otpCode.trim(), redirect:false}) as any;
      if(res?.error){ setToast("Invalid or expired code — try again"); setTimeout(()=>setToast(null),3000); return; }
      setShowAuth(false); setOtpSent(false); setOtpCode(""); setToast("Signed in");
      setTimeout(()=>setToast(null),2000);
      setTimeout(()=>{ if(loginRedirect){ window.location.href = loginRedirect; } else { window.location.reload(); } },900);
    }catch(e:any){ setToast(e.message || "Sign in failed"); setTimeout(()=>setToast(null),3000); }
    finally{ setAuthLoading(false); }
  };

  const handleOAuth = async (provider: "google"|"apple"|"linkedin") => {
    await signIn(provider, { callbackUrl: "/" });
  };

  const handleMagicLink = async () => {
    if (!email) { setToast("Enter your email first"); setTimeout(()=>setToast(null),2500); return; }
    setAuthLoading(true);
    try {
      const res = await signIn("email", { email, redirect: false }) as any;
      if (res?.error) {
        setToast(res.error || "Failed to send magic link — check GMAIL_USER/GMAIL_PASS config");
      } else {
        setToast("Magic link sent — check your inbox 📮");
      }
    } catch (e: any) {
      setToast(e.message || "Failed to send magic link");
    } finally {
      setAuthLoading(false);
    }
  };

  // Deep links: /?tab=studio etc. activate the matching tab, then clean the URL.
  // /platform?auth=signin|signup auto-opens the modal (reset-password loop) and
  // callbackUrl redirects after a successful login.
  const [loginRedirect, setLoginRedirect] = useState<string|null>(null);
  useEffect(()=>{
    try{
      const params = new URLSearchParams(window.location.search);
      const auth = params.get("auth");
      const cb = params.get("callbackUrl");
      const t = params.get("tab");
      const paywall = params.get("paywall");
      const source = params.get("source") || "deep-link";
      const valid = ["dashboard","studio","review","practice","academy","community","messages","profile"];
      if(t && valid.includes(t)) setActive(t);
      if(auth==="signin"||auth==="signup"){ setAuthMode(auth); setShowAuth(true); }
      if(cb && cb.startsWith("/")) setLoginRedirect(cb);
      if(paywall==="1"){ setPaywallSource(source); setShowPaywall(true); }
      if(auth||cb||t||paywall){
        const u = new URL(window.location.href);
        ["tab","auth","callbackUrl","paywall","source"].forEach(k=>u.searchParams.delete(k));
        window.history.replaceState({}, "", u.toString());
      }
    }catch{}
  },[]);
  const handleSubscribe = async (provider: "payu"|"paypal") => {
    if (status !== "authenticated") { setShowAuth(true); return; }
    const tier = selectedTier;
    const billingPeriod = tier === "lifetime" ? "lifetime" : selectedBilling;
    if(provider==="payu" && !/^\d{10}$/.test(payPhone.replace(/\D/g,""))){
      setToast("Enter your 10-digit phone number (for payment receipts)");
      setTimeout(()=>setToast(null),3500);
      return;
    }

    if(provider==="paypal"){
      try{
        setToast("Creating PayPal order…");
        const res=await fetch("/api/checkout/paypal",{
          method:"POST",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({tier,billingPeriod}),
        });
        const j=await res.json();
        if(!res.ok){
          if(j.code==="NOT_CONFIGURED"){
            setToast("PayPal is not configured yet.");
            setTimeout(()=>setToast(null),3500);
            return;
          }
          if(j.code==="LIFETIME_PRICE_NOT_CONFIGURED"){
            setToast("International Lifetime price is being configured — use an India gateway for now.");
            setTimeout(()=>setToast(null),4500);
            return;
          }
          throw new Error(j.error);
        }
        if(j.approveUrl){
          setToast("Redirecting to PayPal…");
          window.location.href=j.approveUrl;
        } else throw new Error("No approval URL returned");
      }catch(e:any){
        setToast("PayPal error: "+e.message);
        setTimeout(()=>setToast(null),4000);
      }
      return;
    }

    if(provider==="payu"){
      try{
        setToast("Creating PayU checkout…");
        const res=await fetch("/api/checkout/payu",{
          method:"POST",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({
            tier,
            billingPeriod,
            phone: payPhone.replace(/\D/g,""),
            useCoins: useCoinsToggle,
          }),
        });
        const j=await res.json();
        if(!res.ok){
          if(j.code==="NOT_CONFIGURED"){
            setToast("PayU is not configured yet.");
            setTimeout(()=>setToast(null),3500);
            return;
          }
          throw new Error(j.error || "PayU checkout could not start");
        }
        if(!j.action || !j.fields) throw new Error("Invalid PayU checkout response");
        setToast(j.coinsApplied ? `${j.coinsApplied} coins reserved • opening PayU…` : "Redirecting to PayU…");
        const form=document.createElement("form");
        form.method="POST";
        form.action=j.action;
        Object.entries(j.fields as Record<string,string>).forEach(([name,value])=>{
          const input=document.createElement("input");
          input.type="hidden";
          input.name=name;
          input.value=String(value);
          form.appendChild(input);
        });
        document.body.appendChild(form);
        form.submit();
      }catch(e:any){
        setToast("PayU error: "+e.message);
        setTimeout(()=>setToast(null),4000);
      }
      return;
    }

  };

  // ===== Live Camera =====
  useEffect(()=>{
    if (active !== "studio") {
      if (stream) { stream.getTracks().forEach(t=>t.stop()); setStream(null); }
      return;
    }
    let cancelled=false;
    (async()=>{
      try{
        setCameraError(null);
        const s = await navigator.mediaDevices.getUserMedia({ video:{ width:1280, height:720, facingMode:"user" }, audio:true });
        if(cancelled) { s.getTracks().forEach(t=>t.stop()); return; }
        setStream(s);
        if(videoRef.current) videoRef.current.srcObject = s;
      }catch(e:any){
        setCameraError(e.message || "Camera/mic permission denied. Check browser settings.");
      }
    })();
    return ()=>{ cancelled=true; };
  },[active]);

  useEffect(()=>{
    if(stream && videoRef.current) videoRef.current.srcObject = stream;
  },[stream]);

  // Fetch latest recordings when Review tab opened + authenticated
  useEffect(()=>{
    if(active!=="review" || status!=="authenticated") return;
    (async()=>{
      try{
        const r = await fetch("/api/recordings?limit=3");
        const j = await r.json();
        if(r.ok) setLatestRecordings(j.recordings || []);
        if(j.recordings?.[0]?.review) setRealReview(j.recordings[0].review);
        else if(j.recordings?.[0]?.id){
          const rv = await fetch(`/api/review?recordingId=${j.recordings[0].id}`);
          const rj = await rv.json();
          if(rj.review) setRealReview(rj.review);
        }
      }catch{}
    })();
  },[active, status]);

  // Referral: capture ?ref= and fetch wallet
  useEffect(()=>{
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if(ref){
      localStorage.setItem("lingaux_ref", ref.toUpperCase());
      // clean URL without reload
      const u = new URL(window.location.href); u.searchParams.delete("ref"); window.history.replaceState({}, "", u.toString());
      setToast(`Referral code ${ref.toUpperCase()} applied — sign up to unlock milestone rewards for your inviter!`);
      setTimeout(()=>setToast(null),3000);
    }
  },[]);
  useEffect(()=>{
    if(status!=="authenticated") return;
    (async()=>{
      const pendingRef = localStorage.getItem("lingaux_ref");
      if (pendingRef) {
        try {
          const claim = await fetch("/api/referral", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: pendingRef }),
          });
          if (claim.ok) localStorage.removeItem("lingaux_ref");
        } catch {}
      }
      fetch("/api/referral").then(r=>r.json()).then(j=>{
        if(j.code){ setRefCode(j.code); setRefLink(j.link); setRefCoins(j.coins||0); setRefCount(j.referrals?.length||0); }
      }).catch(()=>{});
    })();
  },[status]);

  // Load the signed-in user's OWN data: recordings (lock + stats), leaderboard, community.
  // Empty arrays stay empty (honest empty states) — nothing is ever hardcoded.
  useEffect(()=>{
    if(status!=="authenticated") return;
    (async()=>{
      try{
        const r = await fetch("/api/recordings?limit=50");
        const j = await r.json();
        const recs = r.ok ? (j.recordings||[]) : [];
        setMyRecordings(recs);
        setHasRecorded(recs.length>0);
        const latest = recs[0];
        if(latest?.reviewUnlockAt){
          setLockHours(Math.max(0, Math.ceil((new Date(latest.reviewUnlockAt).getTime()-Date.now())/3600000)));
        } else setLockHours(0);
        if(latest?.review) setRealReview(latest.review);
      }catch{}
      try{
        const lb = await fetch("/api/leaderboard").then(x=>x.json()).catch(()=>null);
        if(lb?.leaderboard) setLeaderboard(lb.leaderboard);
      }catch{}
      try{
        const f = await fetch("/api/community?limit=20").then(x=>x.json()).catch(()=>null);
        if(f?.posts) setFeed(f.posts);
      }catch{}
    })();
  },[status]);

  useEffect(()=>{
    if(active==="academy"){
      fetch("/api/courses").then(r=>r.json()).then(j=> setCourses(j.courses||[])).catch(()=>{});
    }
  },[active]);

  const startLiveRecord = async () => {
    if(!stream){ setCameraError("No camera — grant permission first"); return; }
    setRecordedBlob(null); setPreviewUrl(null); setTranscript(null); setLocalScan(null);
    setRecording(true); setRecordTime(0);
    // Bitrate cap: 5-min take stays ~32MB (under Supabase's 50MB file limit)
    const chunks: BlobPart[] = [];
    const mr = new MediaRecorder(stream, {
      mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm",
      videoBitsPerSecond: 800_000,
      audioBitsPerSecond: 64_000,
    });
    mediaRecorderRef.current = mr;
    // Live on-device transcript via Web Speech API (Chrome/Edge — free, no upload).
    let recText = "";
    let sr: any = null;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SR) {
      try {
        sr = new SR();
        sr.continuous = true; sr.interimResults = false; sr.lang = "en-US";
        sr.onresult = (e: any) => {
          for (let i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) recText += " " + String(e.results[i][0].transcript).trim();
          }
        };
        sr.onerror = () => {}; // permission/deny — transcript just stays empty
        sr.start();
      } catch { sr = null; }
    }
    mr.ondataavailable = e => { if(e.data.size>0) chunks.push(e.data); };
    mr.onstop = async () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      setRecordedBlob(blob);
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      setRecording(false);
      try { sr?.stop(); } catch {}
      // On-device scan from the live transcript — works with ZERO upload
      const dur = recordTime || Math.round(blob.size/16000) || 180;
      if (recText.trim()) {
        setTranscript(recText.trim());
        (window as any).__lastTranscript = recText.trim();
        const words = recText.split(/\s+/).filter(Boolean).length;
        const fillers = (recText.match(/\b(um+|uh+|hmm+|like|you know|basically|actually|literally|sort of|kind of)\b/gi) || []).length;
        const wpm = dur > 5 ? Math.round(words / (dur/60)) : 0;
        const tip = fillers >= 8
          ? `${fillers} fillers — this week drill the Pause Drill: every 'umm' becomes 1.5s of silence.`
          : wpm > 165 ? `${wpm} wpm — you are rushing. The confident band is 130-160; slow the key line.`
          : wpm && wpm < 115 ? `${wpm} wpm — slow drag. Speed to the band: 130-160.`
          : fillers === 0 && wpm >= 115 && wpm <= 165 ? "Zero-ish fillers and pace in the band — strong take. Next: check your structure in Review."
          : "Transcript captured — open Review for the full structure check.";
        setLocalScan({ words, fillers, wpm, tip });
      }
      // Upload + review: direct-to-Supabase via signed URL (bypasses Vercel 4.5MB limit)
      // Size guard: the bucket's file limit is 50MB — larger takes still got
      // their LOCAL scan above; skip the upload honestly.
      if (blob.size > 50 * 1024 * 1024) {
        setToast("Video over 50MB — your local scan is saved above. Upload skipped."); setTimeout(()=>setToast(null),5000);
        return;
      }
      try{
        const duration = recordTime || Math.round(blob.size/16000) || 180;
        // 1. Get signed upload URL (also enforces freemium via /api/recordings later)
        const upu = await fetch("/api/recordings/upload-url", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ ext: "webm" }) });
        const uuj = await upu.json();
        if(!upu.ok){
          if(uuj.code==="PAYWALL") triggerPaywall("studio-limit");
          else if(uuj.code==="NO_STORAGE") setToast("Video storage not configured — check SUPABASE_URL/SERVICE_ROLE in Vercel");
          else setToast(uuj.error || "Could not start upload");
          setTimeout(()=>setToast(null),4000);
          return;
        }
        // 2. Upload the video DIRECTLY to Supabase Storage
        const put = await fetch(uuj.signedUrl, { method:"PUT", body: blob, headers:{ "Content-Type":"video/webm" } });
        if(!put.ok) throw new Error(`Storage upload failed (${put.status})`);
        // 3. Create the DB row + 24h lock
        const rec = await fetch("/api/recordings", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ topic, duration, videoPath: uuj.path, audioUrl: "" }) });
        const rj = await rec.json();
        if(!rec.ok){
          if(rj.code==="PAYWALL") triggerPaywall("studio-limit");
          else throw new Error(rj.error);
          return;
        }
        setHasRecorded(true); setLockHours(24);
        setToast(`Uploaded ✓ • ID ${rj.recording.id.slice(0,8)} • Review unlocks in 24h`); setTimeout(()=>setToast(null),4000);
        setApiStatus(`Uploaded: ${rj.recording.id} • ${topic.slice(0,25)}…`);
        if(status==="authenticated"){
          (window as any).__lastRecordingId = rj.recording.id;
          // 4. Triple Scan owns any server-side transcription. This keeps
          // unlimited recording practice cheap: local browser transcript is used
          // when available; otherwise the scan endpoint transcribes only after
          // checking the user's monthly scan quota.
          if((window as any).__lastRecordingId){
            try {
              const rr = await fetch(`/api/review`, {
                method:"POST",
                headers:{"Content-Type":"application/json"},
                body: JSON.stringify({
                  recordingId: rj.recording.id,
                  transcript: (window as any).__lastTranscript || undefined,
                }),
              });
              const rrv = await rr.json().catch(()=>({}));
              if(!rr.ok && rrv.code==="PAYWALL"){
                setToast(rrv.error || "Triple Scan limit reached — recording saved for practice.");
                setTimeout(()=>setToast(null),4500);
              }
            } catch {}
          }
        }
      }catch(e:any){ setToast("Upload/transcribe error: "+e.message); setTimeout(()=>setToast(null),4000); }
      finally{ setIsUploading(false); }
    };
    mr.start(100);
  };

  const stopLiveRecord = () => {
    mediaRecorderRef.current?.stop();
    // onstop will handle upload
  };

  const formatTime = (s:number)=> `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

  if (status !== "authenticated") {
    return <PublicLanding />;
  }

  return (
    <div className="min-h-screen bg-mesh text-white flex flex-col">
      {/* TOP BAR - Glass */}
      <header className="sticky top-0 z-40 glass-strong border-b border-white/[0.08]">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 h-[64px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <img src="/brand/lingaux-logo.png" alt="LINGAUX" className="w-9 h-9 rounded-xl object-contain shadow-lg bg-transparent"/>
              <div>
                <div className="font-serif font-bold tracking-[0.18em] text-[16px] leading-none">LINGAUX</div>
                <div className="text-[10px] tracking-[0.2em] text-white/50 font-medium">SPEAK • LEARN • PROGRESS</div>
              </div>
              <div className="hidden lg:flex ml-4 items-center gap-2 text-[11px] font-semibold px-3 py-1 rounded-full glass border-amber-400/20 text-amber-200">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"/> SYSTEM ONLINE{leaderboard.length>0 ? ` • ${leaderboard.length} RANKED` : ""}
              </div>
            </div>
            <nav className="hidden xl:flex items-center gap-1">
              {tabs.slice(0,5).map(t=>(
                <button key={t.id} onClick={()=>setActive(t.id)} className={`px-3.5 py-2 rounded-full text-[13px] font-medium transition ${active===t.id ? "glass-strong text-white glow-gold border-amber-400/30" : "text-white/60 hover:text-white hover:bg-white/[0.06]"}`}>
                  {t.label}
                </button>
              ))}
              <a href="/guide" className="px-3.5 py-2 rounded-full text-[13px] font-medium text-white/60 hover:text-white">Guide</a>
              <a href="/games" className="px-3.5 py-2 rounded-full text-[13px] font-medium text-white/60 hover:text-white">Games</a>
              <a href="/leaderboard" className="px-3.5 py-2 rounded-full text-[13px] font-medium text-white/60 hover:text-white">Leaderboard</a>
            </nav>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            <div className="hidden md:flex items-center gap-2 glass rounded-full px-3 py-1.5">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-sm">🔥</div>
              <div className="text-xs leading-none"><div className="font-bold">{status==="authenticated" ? `${myStreak} Day Streak` : "No Streak"}</div><div className="text-white/50 text-[10px]">{status==="authenticated" ? (myStreak>0 ? "Keep going!" : "Record today!") : "Sign in"}</div></div>
            </div>
            <div className="hidden md:flex items-center gap-1.5 glass rounded-full px-2.5 py-1.5">
              <span className="text-amber-300">⚡</span><span className="text-sm font-bold">{status==="authenticated" ? myXp.toLocaleString() : 0}</span><span className="text-xs text-white/50 hidden lg:inline">XP</span>
              <span className="ml-1 px-2 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-black">LVL {status==="authenticated" ? myLevel : 1}</span>
            </div>
            {status==="authenticated" && (
              <div className="hidden md:flex items-center gap-1 glass rounded-full px-2.5 py-1.5">
                <span className="text-amber-300">◆</span><span className="text-sm font-bold">{refCoins}</span><span className="text-xs text-white/50 hidden lg:inline">coins</span>
              </div>
            )}
            {status==="authenticated" && (
              <div className="hidden md:flex items-center gap-2 glass rounded-full px-3 py-1.5 text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"/>
                <span className="font-semibold">{session?.user?.name || session?.user?.email?.split("@")[0]}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${sessionTier==="free" ? "bg-white/15":"bg-amber-400 text-black"}`}>{tierLabel}</span>
              </div>
            )}
            {(session?.user as any)?.role==="admin" || (session?.user as any)?.isAdmin ? (
              <a href="/admin" className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-400 text-black text-xs font-black">◆ ADMIN</a>
            ) : null}
            {sessionTier!=="free" ? (
              <button onClick={()=>triggerPaywall("header")} className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-600 text-black text-xs font-bold glow-gold">◆ {tierLabel} • Plans</button>
            ):(
              <button onClick={()=>triggerPaywall("header")} className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-black text-[13px] font-bold hover:bg-zinc-100 transition">View Plans</button>
            )}
            {status==="authenticated" ? (
              <>
                {session?.user?.image ? (
                  <img src={session.user.image} alt={myName} title={myName} className="w-9 h-9 rounded-full object-cover border border-white/15"/>
                ) : (
                  <div title={myName} className="w-9 h-9 rounded-full bg-white text-black grid place-items-center font-black">{avatarOf(session?.user?.name||session?.user?.email)}</div>
                )}
                <button onClick={()=> signOut({ callbackUrl: "/" })} title="Log out" className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-full glass text-[13px] font-bold hover:bg-white/10 transition">⏻ Log out</button>
              </>
            ) : (
              <>
                <button onClick={()=>{ setAuthMode("signin"); setShowAuth(true); }} className="px-3 sm:px-4 py-2 rounded-full text-[13px] font-bold text-white/80 hover:text-white transition">Log in</button>
                <button onClick={()=>{ setAuthMode("signup"); setShowAuth(true); }} className="px-3 sm:px-4 py-2 rounded-full bg-white text-black text-[13px] font-bold hover:bg-zinc-100 transition">Sign up</button>
              </>
            )}
          </div>
        </div>
        {/* Mobile tab scroll */}
        <div className="xl:hidden border-t border-white/[0.06] overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1 px-3 py-2">
            {tabs.map(t=>(
              <button key={t.id} onClick={()=>setActive(t.id)} className={`whitespace-nowrap px-3.5 py-2 rounded-full text-[13px] font-medium transition ${active===t.id ? "bg-white text-black font-bold" : "text-white/60 glass"}`}>{t.icon} {t.label}</button>
            ))}
          </div>
        </div>
      </header>

      <div className="flex flex-1 max-w-[1600px] w-full mx-auto">
        {/* Sidebar - Desktop */}
        <aside className="hidden xl:flex w-[260px] shrink-0 flex-col gap-4 p-4 sticky top-[64px] h-[calc(100vh-64px)] overflow-y-auto">
          <div className="glass-card rounded-[20px] p-4">
            <div className="flex items-center gap-3">
              {status==="authenticated" && session?.user?.image ? (
                <img src={session.user.image} className="w-10 h-10 rounded-full object-cover"/>
              ) : (
                <div className="w-10 h-10 rounded-full bg-white text-black grid place-items-center font-black">{status==="authenticated" ? avatarOf(session?.user?.name||session?.user?.email) : "?"}</div>
              )}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold leading-none">{status==="authenticated" ? myName : "Guest"}</div>
                <div className="text-xs text-white/50 truncate">{status==="authenticated" ? `${session?.user?.email} • ${tierLabel}` : "Sign in to track progress"}</div>
              </div>
              <span className={`w-2 h-2 rounded-full ${sessionTier==="free" ? "bg-amber-400":"bg-emerald-400"} animate-pulse`}/>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="glass rounded-xl py-2"><div className="text-sm font-bold">{status==="authenticated" ? myRecordings.length : 0}</div><div className="text-[10px] text-white/50">Records</div></div>
              <div className="glass rounded-xl py-2"><div className="text-sm font-bold">{status==="authenticated" ? myXp : 0}</div><div className="text-[10px] text-white/50">XP</div></div>
              <div className="glass rounded-xl py-2"><div className="text-sm font-bold">{status==="authenticated" ? (avgScore!=null ? avgScore.toFixed(1) : "—") : "—"}</div><div className="text-[10px] text-white/50">Avg score</div></div>
            </div>
          </div>

          <nav className="space-y-1">
            {tabs.map(t=>(
              <button key={t.id} onClick={()=>setActive(t.id)} className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition text-left ${active===t.id ? "glass-strong text-white border-amber-400/20 shadow-[0_0_20px_rgba(161,98,7,0.15)]" : "text-white/60 hover:text-white hover:bg-white/[0.04]"}`}>
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${active===t.id ? "bg-white text-black" : "glass"}`}>{t.icon}</span>
                {t.label}
                {t.id==="messages" && !isPro && <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-amber-400 text-black font-black">PRO</span>}
              </button>
            ))}
            {((session?.user as any)?.role==="admin" || (session?.user as any)?.isAdmin) && (
              <a href="/admin" className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-black bg-amber-400 text-black mt-2">
                <span className="w-8 h-8 rounded-lg bg-black text-amber-400 grid place-items-center">◆</span> ADMIN PANEL
              </a>
            )}
          </nav>

          <div className="glass-card rounded-[20px] p-4 relative overflow-hidden">
            <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-gradient-to-br from-amber-400/30 to-violet-500/20 blur-2xl"/>
            <div className="text-xs font-bold tracking-widest text-amber-300">LINGAUX PLANS</div>
            <div className="mt-1 text-sm font-bold leading-tight">More scans. More practice. Deeper coaching.</div>
            <div className="mt-1 text-xs text-white/60">Plus from ₹149/mo • Pro from ₹299/mo.</div>
            <button onClick={()=>triggerPaywall("sidebar")} className="mt-3 w-full py-2.5 rounded-xl bg-white text-black text-sm font-bold">Compare Plans</button>
            <div className="mt-2 text-[11px] text-white/40 text-center">PayPal • UPI • Cards • Bank</div>
          </div>

          <div className="text-[11px] text-white/30 px-2 leading-relaxed">
             Health: <span className="text-emerald-400">API connected</span><br/> Need help? lingauxofficial@gmail.com
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-7 pb-[88px] xl:pb-6">
          {/* DASHBOARD */}
          {active==="dashboard" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-cyan-400/20 bg-gradient-to-r from-cyan-400/10 via-white/[0.035] to-violet-400/10 p-4 md:p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-black uppercase tracking-widest text-cyan-300">Today's English warm-up · 5 minutes</div>
                  <h2 className="mt-1 font-bold text-base md:text-lg">Learn one thing. Say it out loud. Use it today.</h2>
                  <p className="mt-1 text-xs md:text-sm text-white/60">Play a practical English challenge, learn from the explanation, then apply it in Studio.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href="/games/arcade" className="px-4 py-2.5 rounded-xl bg-white text-black text-xs md:text-sm font-black hover:bg-cyan-100">Play Skill Arcade →</Link>
                  <button onClick={()=>setActive("studio")} className="px-4 py-2.5 rounded-xl glass text-xs md:text-sm font-bold">Practice speaking</button>
                </div>
              </div>
              {/* Hero */}
              <div className="relative overflow-hidden rounded-[28px] glass-card p-6 md:p-8 lg:p-10">
                <div className="absolute inset-0 bg-gradient-to-br from-violet-600/20 via-transparent to-amber-500/15 pointer-events-none"/>
                <div className="absolute -right-20 -top-20 w-[420px] h-[420px] rounded-full bg-gradient-to-br from-indigo-500/25 to-violet-500/15 blur-[50px] pointer-events-none"/>
                <div className="relative grid lg:grid-cols-[1.15fr_0.85fr] gap-8 items-center">
                  <div>
                    <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1.5 text-xs font-semibold text-white/80 border-white/10">
                      <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse"/> Your adaptive communication training system
                    </div>
                    <h1 className="mt-4 font-serif text-[32px] md:text-[44px] font-bold leading-[0.9] tracking-tight">
                      Find what is holding your communication back.<br/>
                      <span className="text-gradient-gold">Train it.</span> <span className="text-gradient-neon">Prove improvement.</span>
                    </h1>
                    <p className="mt-3 text-white/65 text-[14px] md:text-[15px] leading-relaxed max-w-[560px]">
                      Record naturally. LINGAUX reads your voice, body and message, identifies the highest-leverage weakness, then builds the next practice around it. Every reassessment shows whether your communication actually changed.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <button onClick={()=>{ captureProductEvent(ANALYTICS_EVENTS.diagnosticStarted, { source: "dashboard_hero", plan: sessionTier }); setActive("studio"); }} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-black font-bold text-sm hover:bg-zinc-100 transition">
                        <span className="w-7 h-7 rounded-full bg-black text-white grid place-items-center">▶</span> Run my communication diagnostic
                      </button>
                      <button onClick={()=>{ captureProductEvent(ANALYTICS_EVENTS.tripleScanExplored, { source: "dashboard_hero", plan: sessionTier }); setActive("review"); }} className="px-6 py-3 rounded-full glass font-semibold text-sm hover:bg-white/10 transition">Explore the Triple Scan</button>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-white/50">
                      <span className="flex items-center gap-1.5"><span className="w-5 h-5 rounded-full glass grid place-items-center text-[11px]">✓</span> Start free</span>
                      <span className="flex items-center gap-1.5"><span className="w-5 h-5 rounded-full glass grid place-items-center text-[11px]">✓</span> 60-sec diagnostic</span>
                      <span className="flex items-center gap-1.5"><span className="w-5 h-5 rounded-full glass grid place-items-center text-[11px]">✓</span> Cancel anytime</span>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="absolute -top-6 -right-6 z-10 hidden lg:block"><CharacterLeaderboard/></div>
                    <div className="glass-card rounded-[24px] p-4 md:p-5">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-bold tracking-widest text-white/60">TODAY&apos;S PROGRESS</div>
                        <div className="text-xs px-2.5 py-1 rounded-full bg-emerald-500 text-white font-bold">{status!=="authenticated" ? "Sign in to begin" : planDay===0 ? "Day 0 / 30" : `Day ${planDay} / 30`}</div>
                      </div>
                      <div className="mt-4 grid grid-cols-3 gap-3">
                        {[
                          {k:"Overall",v:realReview?.overallScore},
                          {k:"Fluency",v:realReview?.audioScore},
                          {k:"Video",v:realReview?.videoScore},
                        ].map(c=>(
                          <div key={c.k} className="glass rounded-2xl p-3 text-center">
                            <div className="text-[11px] text-white/50 font-semibold tracking-widest">{c.k}</div>
                            <div className="text-xl font-black">{typeof c.v==="number" ? c.v.toFixed(1) : "—"}</div>
                            <div className="text-[11px] font-bold text-white/40">{typeof c.v==="number" ? "latest review" : "record to begin"}</div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 h-2 rounded-full bg-white/10 overflow-hidden flex">
                        <div className="h-full bg-gradient-to-r from-violet-500 to-indigo-500" style={{width:`${planPct}%`}}/>
                      </div>
                      <div className="mt-2 flex justify-between text-[11px] text-white/50"><span>{planDay===0 ? "30-day plan • record your first video" : `${planPct}% of your 30-day plan`}</span><span>{planPct}%</span></div>
                      {realReview?.aiFeedback ? (
                        <div className="mt-4 flex items-center gap-3 glass rounded-xl p-3">
                          <div className="w-9 h-9 rounded-full bg-white text-black grid place-items-center font-black shrink-0">AI</div>
                          <div className="flex-1 min-w-0"><div className="text-xs font-bold">Latest AI feedback</div><div className="text-xs text-white/60 truncate">{String(realReview.aiFeedback).slice(0,90)}</div></div>
                        </div>
                      ) : (
                        <button onClick={()=>setActive("studio")} className="mt-4 w-full glass rounded-xl p-3 text-sm font-bold hover:bg-white/10 transition">▶ Record your first 5-min video — free</button>
                      )}
                    </div>
                    {/* floating */}
                    <div className="hidden lg:flex absolute -right-4 -bottom-6 glass-strong rounded-2xl px-4 py-3 items-center gap-3 shadow-xl rotate-[1deg]">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 grid place-items-center text-black font-black">30</div>
                      <div><div className="text-sm font-bold leading-none">Game Plan PDF</div><div className="text-xs text-white/60">Auto-generated • Pro</div></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Adaptive priority — the next best action from the latest Triple Scan */}
              <div className="glass-card rounded-[24px] p-5 md:p-6 border-violet-400/20 relative overflow-hidden">
                <div className="absolute -right-16 -top-20 w-60 h-60 rounded-full bg-violet-500/10 blur-[70px] pointer-events-none"/>
                <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="max-w-3xl">
                    <div className="text-[10px] font-black tracking-[0.2em] text-violet-200">{realReview ? "YOUR PRIORITY SKILL • FROM LATEST TRIPLE SCAN" : "START HERE • 1ST DIAGNOSTIC"}</div>
                    <h2 className="mt-2 font-serif text-2xl md:text-[30px] font-bold">{realReview ? trainingPriority.label : "Find the one behavior holding your communication back."}</h2>
                    <p className="mt-2 text-sm text-white/60 leading-relaxed">{realReview ? trainingPriority.drill : "Record naturally once. LINGAUX will compare your voice, body and message, then choose the highest-leverage behavior to train first."}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {realReview ? (<>
                      <Link href="/train" onClick={()=>captureProductEvent(ANALYTICS_EVENTS.priorityTrainingOpened, { priority: trainingPriority.key, source: "dashboard" })} className="px-5 py-3 rounded-full bg-white text-black text-sm font-black">Train this now →</Link>
                      <Link href="/scan" onClick={()=>captureProductEvent(ANALYTICS_EVENTS.tripleScanExplored, { source: "dashboard_priority" })} className="px-5 py-3 rounded-full glass text-sm font-bold">Why this skill?</Link>
                      <Link href="/progress" onClick={()=>captureProductEvent(ANALYTICS_EVENTS.progressProofOpened, { source: "dashboard_priority" })} className="px-5 py-3 rounded-full glass text-sm font-bold text-emerald-200">Progress proof</Link>
                    </>) : (
                      <Link href="/start" onClick={()=>captureProductEvent(ANALYTICS_EVENTS.diagnosticStarted, { source: "dashboard_priority" })} className="px-5 py-3 rounded-full bg-white text-black text-sm font-black">Run first diagnostic →</Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="grid md:grid-cols-3 gap-4">
                {[
                  {label:"Daily Streak", value: status==="authenticated" ? `${myStreak} day${myStreak===1?"":"s"}` : "—", sub: status==="authenticated" ? (myStreak>0 ? "Keep it burning — record today" : "Record today to start your streak") : "Sign in to track streaks", icon:"🔥", cta:"Keep streak"},
                  {label:"Total Speaking Time", value: status==="authenticated" ? (myRecordings.length? speakTime : "0m") : "—", sub: status==="authenticated" ? `${myRecordings.length} recording${myRecordings.length===1?"":"s"} • your actual practice` : "Sign in to track practice", icon:"⏱", cta:"View history"},
                  {label:"Community Rank", value: status==="authenticated" ? (myEntry ? `#${myEntry.rank}` : "—") : "—", sub: status==="authenticated" ? (myEntry ? `${myXp} XP • ${leaderboard.length} ranked` : "Record to enter the rankings") : "Sign in to compete", icon:"🏆", cta:"Leaderboard"},
                ].map(s=>(
                  <div key={s.label} className="glass-card rounded-2xl p-5 relative overflow-hidden">
                    <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-br from-white/5 to-transparent rounded-full blur-2xl"/>
                    <div className="flex items-start justify-between">
                      <div className="w-9 h-9 rounded-xl glass grid place-items-center">{s.icon}</div>
                      <button onClick={()=> triggerPaywall("stats")} className="text-xs font-semibold px-3 py-1.5 rounded-full glass">{s.cta} →</button>
                    </div>
                    <div className="mt-3 text-xs font-bold tracking-widest text-white/50">{s.label.toUpperCase()}</div>
                    <div className="text-2xl font-black">{s.value}</div>
                    <div className="text-xs text-white/50 mt-1">{s.sub}</div>
                  </div>
                ))}
              </div>

              {/* Refer & Earn */}
              <div className="glass-card rounded-[24px] p-6 border-amber-400/20 relative overflow-hidden">
                <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-gradient-to-br from-amber-400/20 to-orange-500/10 blur-2xl"/>
                  <div className="relative flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-2 text-xs font-black tracking-widest text-amber-300">◆ REFER & EARN • 80 coins = ₹80 LINGAUX credit</div>
                    <h3 className="mt-1 font-serif text-xl font-bold">Invite friends, earn LINGAUX credit</h3>
                    <p className="text-sm text-white/60 mt-1">Earn 20 coins after email verification + 20 after the first valid recording + 40 after the first paid upgrade. Subscription checkout can use coins for up to 50% of the price.</p>
                  </div>
                  <div className="glass rounded-xl px-4 py-2 text-center">
                    <div className="text-xs text-white/50">Wallet</div><div className="text-xl font-black text-amber-300">{refCoins} coins</div><div className="text-xs text-white/40">{refCount} referrals</div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <div className="flex-1 min-w-[220px] glass rounded-xl px-3 py-2 flex items-center gap-2">
                    <span className="text-xs text-white/50 truncate">{refLink || (status==="authenticated" ? "Loading link…" : "Sign in to get your link")}</span>
                  </div>
                  <button onClick={async()=>{ if(refLink){ await navigator.clipboard.writeText(refLink); setToast("Link copied ✓"); setTimeout(()=>setToast(null),2000); } else if(status!=="authenticated"){ setShowAuth(true); } }} className="px-5 py-2 rounded-full bg-white text-black font-bold text-sm">Copy Link</button>
                  <a href="/guide" className="px-5 py-2 rounded-full glass font-semibold text-sm">How it works</a>
                  <Link href="/leaderboard" className="px-5 py-2 rounded-full glass font-semibold text-sm">Leaderboard</Link>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="px-3 py-1 rounded-full glass">Use coins at checkout: choose “Pay with coins”</span>
                  <span className="px-3 py-1 rounded-full glass">Human coaching: Coming soon • verified coaches and booking are not available yet</span>
                </div>
              </div>

              {/* 4 problems */}
              <div className="glass-card rounded-[24px] p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-xl font-bold">One engine. Four transformations.</h3>
                    <p className="text-sm text-white/60 mt-1">LINGAUX isn’t just “public speaking” — it fixes the real anxieties.</p>
                  </div>
                  <button onClick={()=>setActive("academy")} className="px-4 py-2 rounded-full bg-white text-black text-sm font-bold">Explore tracks</button>
                </div>
                <div className="mt-6 grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {t:"Career & Interviews", d:"STAR answers, salary negotiation, executive presence", m:"What you'll learn", g:"from-violet-500 to-indigo-500"},
                    {t:"Social & Confidence", d:"Small talk, networking, dating conversations", m:"What you'll learn", g:"from-emerald-500 to-teal-500"},
                    {t:"Creator & Voice", d:"Reels, podcasts, pitching with vocal variety", m:"What you'll learn", g:"from-amber-500 to-orange-500"},
                    {t:"Leadership", d:"Meetings, storytelling, difficult feedback", m:"What you'll learn", g:"from-pink-500 to-rose-500"},
                  ].map(card=>(
                    <div key={card.t} className="rounded-2xl p-[1px] bg-gradient-to-br from-white/15 to-white/5">
                      <div className="rounded-2xl glass p-4 h-full">
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.g} grid place-items-center text-white`}>◆</div>
                        <div className="mt-3 font-bold text-sm">{card.t}</div>
                        <div className="mt-1 text-xs text-white/60 leading-relaxed">{card.d}</div>
                        <div className="mt-3 text-xs font-bold text-emerald-300">{card.m}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* How it works - LINGAUX steps */}
              <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-6">
                <div className="glass-card rounded-[24px] p-6">
                  <div className="text-xs font-black tracking-[0.2em] text-white/50">HOW IT WORKS • THE LINGAUX LOOP</div>
                  <div className="mt-4 space-y-4">
                    {[
                      {n:"01", t:"Record 5-min impromptu", d:"Pick a random topic. No script. Camera on. The discomfort is the data.", a:"Studio →"},
                      {n:"02", t:"Wait 24h (Detachment)", d:"Science: you judge yourself objectively only after a day. App locks review.", a:"18h left →"},
                      {n:"03", t:"Triple-Scan Review", d:"Transcript coaching estimates pace and fillers. Replay the muted video yourself for body-language feedback.", a:"See scan →"},
                      {n:"04", t:"1 Weakness / Week", d:"Focus on ONE leak for 7 days. Daily 10-min drills. Track effort, not perfection.", a:"My plan →"},
                    ].map(s=>(
                      <div key={s.n} className="flex gap-4 glass rounded-2xl p-4">
                        <div className="w-10 h-10 rounded-xl bg-white text-black grid place-items-center font-black text-sm shrink-0">{s.n}</div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm">{s.t}</div>
                          <div className="text-xs text-white/60 mt-1 leading-relaxed">{s.d}</div>
                        </div>
                        <button onClick={()=>setActive(s.n==="01"?"studio": s.n==="03"?"review":"practice")} className="hidden sm:inline-flex self-center text-xs font-bold px-3 py-1.5 rounded-full bg-white text-black shrink-0">{s.a}</button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="glass-card rounded-[24px] p-6 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-violet-500/10 pointer-events-none"/>
                    <div className="relative">
                      <div className="inline-flex items-center gap-2 text-xs font-black tracking-widest text-amber-300"><span>◆</span> TODAY&apos;S DRILL • 10 MIN</div>
                      <div className="mt-3 font-bold">The Pause Drill — Kill filler words</div>
                      <div className="mt-1 text-sm text-white/60">Replace “umm” with 1.5s silence. Record 3 takes. AI detects hesitation.</div>
                      <div className="mt-4 flex gap-2">
                        <button onClick={()=>setActive("practice")} className="flex-1 py-2.5 rounded-xl bg-white text-black font-bold text-sm">Start drill</button>
                        <button onClick={()=>{ setToast("Today's drill: replace every 'umm' with 1.5s of silence. Record 3 takes in Studio — AI scores hesitation."); setTimeout(()=>setToast(null),4000); }} className="px-4 py-2.5 rounded-xl glass text-sm font-semibold">How?</button>
                      </div>
                      <div className="mt-3 flex items-center gap-2 text-xs text-white/50"><span className="w-2 h-2 rounded-full bg-emerald-400"/> A fresh 10-min drill every day</div>
                    </div>
                  </div>
                  <div className="glass-card rounded-[24px] p-6">
                    <div className="flex items-center justify-between"><div className="font-bold text-sm">Global Leaderboard</div><span className="text-xs px-2 py-1 rounded-full glass">Live</span></div>
                    <div className="mt-4 space-y-2">
                      {leaderboard.length===0 ? (
                        <div className="glass rounded-xl p-4 text-sm text-white/60 text-center">No rankings yet — your first recording puts you on the board.</div>
                      ) : (
                        <>
                          {leaderboard.slice(0,4).map((p:any)=>{
                            const isMe = p.id===(session?.user as any)?.id;
                            return (
                              <div key={p.id||p.rank} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl ${isMe? "glass-strong border-amber-400/20":"glass"}`}>
                                <span className={`w-6 h-6 rounded-full grid place-items-center text-xs font-black ${p.rank===1?"bg-amber-400 text-black": p.rank===2?"bg-zinc-300 text-black": p.rank===3?"bg-amber-600 text-white":"bg-white/10"}`}>{p.rank}</span>
                                {p.image ? <img src={p.image} className="w-7 h-7 rounded-full"/> : <div className="w-7 h-7 rounded-full bg-white text-black grid place-items-center text-xs font-black">{avatarOf(p.name)}</div>}
                                <span className="flex-1 text-sm font-semibold">{isMe ? `${p.name} (you)` : p.name}</span>
                                <span className="text-xs font-bold text-amber-300">{p.xp} XP</span>
                              </div>
                            );
                          })}
                          {myEntry && myEntry.rank>4 && (
                            <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl glass-strong border-amber-400/20">
                              <span className="w-6 h-6 rounded-full grid place-items-center text-xs font-black bg-white/10">{myEntry.rank}</span>
                              <div className="w-7 h-7 rounded-full bg-white text-black grid place-items-center text-xs font-black">{avatarOf(myEntry.name)}</div>
                              <span className="flex-1 text-sm font-semibold">{myEntry.name} (you)</span>
                              <span className="text-xs font-bold text-amber-300">{myEntry.xp} XP</span>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STUDIO */}
          {active==="studio" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-serif text-[28px] font-bold leading-none">Studio <span className="text-gradient-gold">• Record</span></h2>
                  <p className="text-sm text-white/60 mt-2">LINGAUX Step 1 — 5-min impromptu. Imperfect is perfect.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline-flex items-center gap-2 glass rounded-full px-3 py-1.5 text-xs font-semibold"><span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"/> Camera • Mic • Transcript ready</span>
                  <button onClick={()=> setTopic(topics[Math.floor(Math.random()*topics.length)])} className="px-4 py-2 rounded-full bg-white text-black text-sm font-bold">New topic ↻</button>
                </div>
              </div>
              <div className="hidden lg:flex justify-end -mt-2"><CharacterStudio/></div>

              <div className="grid lg:grid-cols-[1.25fr_0.75fr] gap-6">
                <div className="glass-card rounded-[24px] overflow-hidden">
                  <div className="p-4 flex items-center justify-between border-b border-white/10">
                    <div className="text-xs font-black tracking-widest text-white/60">TOPIC • IMPROMPTU</div>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${recording? "bg-red-500 text-white animate-pulse":"glass"}`}>{recording? `● REC ${formatTime(recordTime)} / 05:00`:"READY"}</span>
                  </div>
                  <div className="p-6">
                    <div className="glass rounded-2xl p-5 border-amber-400/20">
                      <div className="text-xs font-black tracking-widest text-amber-300">YOUR PROMPT</div>
                      <div className="mt-2 text-lg md:text-xl font-bold leading-tight">“{topic}”</div>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        <span className="px-2.5 py-1 rounded-full glass">No prep • No script</span>
                        <span className="px-2.5 py-1 rounded-full glass">Structure: Point → Example → Point</span>
                        <span className="px-2.5 py-1 rounded-full glass">Aim: 4-5 mins</span>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-white/50 mr-1">Frame:</span>
                      {[
                        {k:"16:9", v:"16/9"},
                        {k:"9:16", v:"9/16"},
                        {k:"Fill", v:"fill"},
                      ].map(f=>(
                        <button key={f.k} onClick={()=>setFrame(f.v as any)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${frame===f.v? "bg-white text-black":"glass text-white/70 hover:text-white"}`}>{f.k}</button>
                      ))}
                      <button onClick={()=>{
                        const el = videoWrapRef.current;
                        if(!el) return;
                        try{
                          if(document.fullscreenElement){ document.exitFullscreen(); }
                          else { el.requestFullscreen?.(); }
                        }catch{}
                      }} className="ml-auto px-3.5 py-1.5 rounded-full text-xs font-bold glass text-white/70 hover:text-white transition">
                        {typeof document!=="undefined" && document.fullscreenElement ? "Minimize" : "Full screen"}
                      </button>
                    </div>
                    <div ref={videoWrapRef} className={`mt-3 rounded-2xl bg-black relative overflow-hidden border border-white/10 ${frame==="9/16"? "aspect-[9/16] max-w-[320px] mx-auto" : frame==="fill"? "fixed inset-0 z-[60] rounded-none" : "aspect-[16/9]"}`}>
                      {frame==="fill" && (
                        <button onClick={()=>{ try{ document.exitFullscreen?.(); }catch{} setFrame("16/9"); }} className="absolute top-3 right-3 z-10 px-3 py-1.5 rounded-full text-xs font-bold bg-white text-black">Minimize ✕</button>
                      )}
                      {/* Live camera */}
                      <video ref={videoRef} autoPlay muted playsInline className={`absolute inset-0 w-full h-full object-cover ${previewUrl ? "hidden" : ""}`} />
                      {previewUrl && (
                        <video src={previewUrl} controls className="absolute inset-0 w-full h-full object-cover bg-black" />
                      )}
                      {!stream && !previewUrl && (
                        <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-zinc-900 to-black">
                          <div className="text-center p-6">
                            <div className="mx-auto w-16 h-16 rounded-full glass grid place-items-center text-white/60">◎</div>
                            <div className="mt-3 text-sm font-bold">{cameraError ? "Camera blocked" : "Initializing camera..."}</div>
                            <div className="text-xs text-white/50 mt-1 max-w-[260px]">{cameraError ? cameraError : "Allow camera & mic to start"}</div>
                            {cameraError && <button onClick={()=> window.location.reload()} className="mt-3 px-4 py-2 rounded-full bg-white text-black text-xs font-bold">Retry</button>}
                          </div>
                        </div>
                      )}
                      {/* Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                      <div className="absolute top-3 left-3 flex items-center gap-2">
                        <span className={`text-xs font-bold px-3 py-1 rounded-full backdrop-blur border ${recording ? "bg-red-500 text-white border-red-400 animate-pulse" : "bg-black/60 text-white border-white/15"}`}>
                          {recording ? `● REC ${formatTime(recordTime)} / 05:00` : previewUrl ? "▶ Preview" : "● LIVE"}
                        </span>
                        {isUploading && <span className="text-xs px-3 py-1 rounded-full bg-amber-400 text-black font-bold animate-pulse">Uploading…</span>}
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-black/60 backdrop-blur border border-white/10">LINGAUX STUDIO • {stream ? "720p • LIVE" : previewUrl ? "Playback" : "Waiting"}</span>
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-black/60 backdrop-blur border border-white/10">{formatTime(recordTime)} • {recording ? "5:00 target" : "Press Start"}</span>
                      </div>
                      {/* Center hint when not recording */}
                      {!recording && !previewUrl && stream && (
                        <div className="absolute inset-0 grid place-items-center pointer-events-none">
                          <div className="text-center">
                            <div className="w-16 h-16 rounded-full bg-white text-black grid place-items-center mx-auto shadow-xl text-xl">●</div>
                            <div className="mt-2 text-xs text-white/70">Look at lens • Hands visible</div>
                          </div>
                        </div>
                      )}
                    </div>

                    {cameraError && <div className="mt-3 glass rounded-xl p-3 text-xs text-amber-300 border-amber-400/20">⚠ {cameraError} — Use Chrome/Edge, allow permissions, or try “New topic ↻” to retry.</div>}
                    {transcript && (
                      <div className="mt-3 glass rounded-xl p-3">
                        <div className="text-xs font-black tracking-widest text-white/50">TRANSCRIPT • WHISPER</div>
                        <div className="mt-2 text-xs leading-relaxed text-white/80 line-clamp-3">{transcript}</div>
                      </div>
                    )}
                    {apiStatus && <div className="mt-3 text-xs text-white/40 text-center">{apiStatus}</div>}

                    <div className="mt-6 flex flex-wrap gap-3">
                      {!recording ? (
                        previewUrl ? (
                          <>
                            <button onClick={()=>{ setPreviewUrl(null); setRecordedBlob(null); setTranscript(null); setLocalScan(null); setRecordTime(0); }} className="flex-1 min-w-[140px] py-3 rounded-full glass font-bold">↻ Retake</button>
                            <button onClick={()=> setActive("review")} className="flex-1 min-w-[140px] py-3 rounded-full bg-white text-black font-black">Go to Review →</button>
                            {localScan && (
                              <div className="w-full glass rounded-2xl p-4 border-violet-400/20">
                                <div className="text-xs font-black tracking-widest text-violet-300">LOCAL SCAN • ON-DEVICE • NO UPLOAD NEEDED</div>
                                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                                  <div className="glass rounded-xl p-2"><div className="text-lg font-black">{localScan.fillers}</div><div className="text-[10px] text-white/50">fillers</div></div>
                                  <div className="glass rounded-xl p-2"><div className="text-lg font-black">{localScan.wpm || "—"}</div><div className="text-[10px] text-white/50">wpm</div></div>
                                  <div className="glass rounded-xl p-2"><div className="text-lg font-black">{localScan.words}</div><div className="text-[10px] text-white/50">words</div></div>
                                </div>
                                <div className="mt-2 text-xs text-white/70">{localScan.tip}</div>
                              </div>
                            )}
                          </>
                        ) : (
                          <button onClick={startLiveRecord} disabled={!stream || isUploading} className="flex-1 min-w-[180px] py-3 rounded-full bg-white text-black font-black flex items-center justify-center gap-2 disabled:opacity-50">
                            <span className="w-8 h-8 rounded-full bg-red-500 text-white grid place-items-center">●</span> Start 5-Min Record
                          </button>
                        )
                      ):(
                        <button onClick={stopLiveRecord} className="flex-1 min-w-[180px] py-3 rounded-full bg-red-500 text-white font-black animate-pulse">■ Stop & Upload</button>
                      )}
                      <button onClick={()=>{setRecordTime(0); setRecording(false); setPreviewUrl(null); setRecordedBlob(null); mediaRecorderRef.current?.stop();}} className="px-6 py-3 rounded-full glass font-semibold">Reset</button>
                      <button onClick={()=>triggerPaywall("studio-ai")} className="px-6 py-3 rounded-full glass font-semibold border-amber-400/20">AI Topic → Pro</button>
                    </div>
                    <div className="mt-3 text-xs text-white/50 text-center">Tip: Don&apos;t restart if you stumble. Recovery is the skill.</div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="glass-card rounded-2xl p-5">
                    <div className="font-bold text-sm">After you record</div>
                    <div className="mt-3 space-y-3">
                      <div className={`flex gap-3 p-3 rounded-xl border ${hasRecorded? "bg-amber-500/10 border-amber-400/20":"glass border-white/10"}`}>
                        <div className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 ${hasRecorded? "bg-amber-400 text-black":"glass"}`}>◷</div>
                        <div className="flex-1">
                          <div className="text-sm font-bold">Detachment Lock — 24h</div>
                          <div className="text-xs text-white/60">{hasRecorded ? `${lockHours}h left until you can review objectively` : "App will lock review to remove self-judgment bias"}</div>
                          {hasRecorded && <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-amber-400" style={{width: `${((24-lockHours)/24)*100}%`}}/></div>}
                        </div>
                      </div>
                      <div className="flex gap-3 p-3 rounded-xl glass">
                        <div className="w-8 h-8 rounded-lg glass grid place-items-center shrink-0">◉</div>
                        <div><div className="text-sm font-bold">Then Triple-Scan</div><div className="text-xs text-white/60">Record and replay audio/video; AI analyzes transcript structure and wording.</div></div>
                      </div>
                    </div>
                    <button onClick={()=>setActive("review")} className="mt-4 w-full py-2.5 rounded-xl glass font-semibold text-sm">Go to Review →</button>
                  </div>

                  <div className="glass-card rounded-2xl p-5">
                    <div className="text-xs font-black tracking-widest text-white/50">PRACTICE EVEN ALONE</div>
                    <div className="mt-3 space-y-2 text-sm">
                      {["Record while walking — forces vocal energy","Mute playback first — see body language","Read transcript aloud — fix structure"].map(t=>(
                        <div key={t} className="flex gap-2 glass rounded-xl px-3 py-2.5"><span className="text-emerald-400">✓</span><span className="text-white/80 text-xs leading-relaxed">{t}</span></div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl p-[1px] bg-gradient-to-br from-amber-400/30 to-violet-500/20">
                    <div className="rounded-2xl bg-[#0A0A0F] p-4">
                      <div className="text-xs font-black tracking-widest text-amber-300">NEED INSPIRATION?</div>
                      <div className="mt-2 text-sm font-bold">Read how the loop works</div>
                      <button onClick={()=>setActive("academy")} className="mt-3 w-full py-2.5 rounded-xl bg-white text-black text-sm font-bold">Open the 30-Day Game Plan →</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* REVIEW */}
          {active==="review" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-serif text-[28px] font-bold leading-none">Review <span className="text-gradient-neon">• Triple-Scan</span></h2>
                  <p className="text-sm text-white/60 mt-2">LINGAUX Step 2 — Replay your recording and review transcript-based feedback. Video scoring is not yet automated.</p>
                </div>
                <div className="flex items-center gap-2">
                  {mockScan ? (
                    <span className="glass rounded-full px-3 py-1.5 text-xs font-bold border-amber-400/30 text-amber-300">◆ DEMO SCAN — add OPENAI_API_KEY for real AI</span>
                  ) : realReview ? (
                    <span className="glass rounded-full px-3 py-1.5 text-xs font-bold border-emerald-400/20 text-emerald-300">● Scan complete • {realReview.overallScore ?? "—"} overall</span>
                  ) : (
                    <span className="glass rounded-full px-3 py-1.5 text-xs font-bold text-white/50">● No scan yet — record to begin</span>
                  )}
                  <button onClick={()=>triggerPaywall("review-export")} className="px-4 py-2 rounded-full bg-white text-black text-sm font-bold">Export PDF</button>
                </div>
              </div>
              {/* Real DB banner */}
              <div className="glass-card rounded-2xl p-4 border-violet-400/20">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm">
                    <span className="font-black tracking-widest text-xs text-violet-300">LIVE DB • </span>
                    {status==="authenticated" ? (
                      latestRecordings.length ? (
                        <span>Latest: <b>{latestRecordings[0].topic.slice(0,40)}</b> • {new Date(latestRecordings[0].recordedAt).toLocaleString()} • {latestRecordings[0].status} {realReview ? `• Score ${realReview.overallScore}` : "• Analysis pending or scan quota not used yet"}</span>
                      ) : <span>No recordings yet — go to Studio and hit Record. DB is wired.</span>
                    ) : <span>Sign in to see your real recordings from the database.</span>}
                  </div>
                  {latestRecordings[0] && !realReview && (
                    <button onClick={async()=>{
                      const r = await fetch(`/api/review?recordingId=${latestRecordings[0].id}`);
                      const j = await r.json();
                      if(j.review) { setRealReview(j.review); setToast("Review loaded from DB"); }
                      else if(j.locked) setToast(`Locked: ${j.hoursLeft}h left before review unlocks`);
                      else setToast(j.error || "No review");
                      setTimeout(()=>setToast(null),3000);
                    }} className="px-4 py-2 rounded-full bg-white text-black text-xs font-bold">Check review status</button>
                  )}
                  {latestRecordings[0] && !realReview && (
                    <button
                      type="button"
                      disabled={reviewRetryBusy}
                      onClick={async()=>{
                        const recordingId = latestRecordings[0]?.id;
                        if (!recordingId || reviewRetryBusy) return;
                        setReviewRetryBusy(true);
                        try {
                          const response = await fetch("/api/review",{
                            method:"POST",
                            headers:{"Content-Type":"application/json"},
                            body:JSON.stringify({recordingId}),
                          });
                          const result = await response.json().catch(()=>({}));
                          if(response.ok){
                            if(result.review) setRealReview(result.review);
                            setToast(result.locked
                              ? "Analysis completed. Your feedback becomes visible after the reflection lock."
                              : "Your Triple Scan has been saved. Check your review.");
                          } else if(result.code==="SCAN_COMPLETE"){
                            setToast("Analysis already finished. Check your review.");
                          } else {
                            setToast(result.error || "Triple Scan could not start. Try again later.");
                          }
                          const refreshed = await fetch("/api/recordings?limit=3",{cache:"no-store"});
                          if(refreshed.ok){
                            const history=await refreshed.json().catch(()=>({}));
                            setLatestRecordings(history.recordings || []);
                            const newest=(history.recordings||[])[0];
                            if(newest?.review) setRealReview(newest.review);
                          }
                        }catch{
                          setToast("Network unavailable. Your recording is still saved.");
                        }finally{
                          setReviewRetryBusy(false);
                          setTimeout(()=>setToast(null),6000);
                        }
                      }}
                      className="px-4 py-2 rounded-full glass border border-amber-400/25 text-amber-100 text-xs font-bold disabled:opacity-40"
                    >{reviewRetryBusy?"Starting scan…":"Run / retry Triple Scan"}</button>
                  )}
                  {latestRecordings[0] && realReview && (
                    <span className={`text-xs px-3 py-1 rounded-full font-bold ${mockScan? "bg-amber-400 text-black" : "bg-emerald-500 text-white"}`}>{mockScan? "◆ Demo scan (not real AI)" : "✓ Real AI scores loaded"}</span>
                  )}
                </div>
                {transcript && <div className="mt-3 glass rounded-xl p-3 text-xs leading-relaxed max-h-24 overflow-auto"><b>Latest transcript (Whisper):</b> {transcript}</div>}
              </div>

              {!realReview && localScan && (
                <div className="glass-card rounded-2xl p-4 border-emerald-400/20 flex flex-wrap items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-white text-black grid place-items-center font-black shrink-0 text-xs">L</div>
                  <div className="flex-1 min-w-0 text-sm text-white/85">
                    <b>Local scan</b> (computed on-device from your live transcript): {localScan.fillers} fillers • {localScan.wpm || "—"} wpm • {localScan.words} words. {localScan.tip}
                  </div>
                </div>
              )}
              {realReview && !mockScan && latestRecordings[0] && (()=>{
                const shareLink = refLink || "https://lingaux.online";
                const imgSrc = `/api/score-card?recordingId=${latestRecordings[0].id}`;
                const shareText = `My speaking score: ${realReview.overallScore ?? "—"}/10 on LINGAUX — can you beat it?`;
                return (
                <div className="glass-card rounded-2xl p-4 border-violet-400/30">
                  <div className="text-xs font-black tracking-widest text-violet-300">SHARE YOUR SCORE</div>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imgSrc} alt="Your speaking score card" className="w-[120px] h-[120px] rounded-2xl object-cover border border-white/15"/>
                    <div className="flex-1 min-w-[220px]">
                      <div className="text-sm text-white/70">Every share carries your referral QR — friends sign up, you earn milestone coins.</div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a href={`https://wa.me/?text=${encodeURIComponent(shareText + " " + shareLink)}`} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-full bg-emerald-500 text-white text-xs font-black">WhatsApp</a>
                        <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareLink)}`} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-full glass text-xs font-bold text-white/85">X</a>
                        <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareLink)}`} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-full glass text-xs font-bold text-white/85">LinkedIn</a>
                        <a href={imgSrc} download={`lingaux-score-${latestRecordings[0].id.slice(0,6)}.png`} className="px-4 py-2 rounded-full glass text-xs font-bold text-white/85">Download</a>
                        <button onClick={async()=>{ try{ await navigator.clipboard.writeText(shareLink); setToast("Link copied ✓"); setTimeout(()=>setToast(null),2000); }catch{} }} className="px-4 py-2 rounded-full glass text-xs font-bold text-white/85">Copy link</button>
                      </div>
                    </div>
                  </div>
                </div>
                );
              })()}
              {realReview && !isPro && !mockScan && (
                <div className="glass-card rounded-2xl p-4 border-amber-400/30 flex flex-wrap items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-amber-400 text-black grid place-items-center font-black shrink-0">◆</div>
                  <div className="flex-1 min-w-0 text-sm text-white/85">This is the <b>standard scan</b>. Pro unlocks the <b>elaborated breakdown</b> — moment-by-moment analysis, where-to-improve in priority order, and a personal 10-min drill plan built from your actual words.</div>
                  <button onClick={()=>triggerPaywall("review-deep")} className="px-5 py-2 rounded-full bg-amber-400 text-black text-xs font-black shrink-0">Upgrade — detailed review</button>
                </div>
              )}
              {mockScan && (
                <div className="glass-card rounded-2xl p-4 border-amber-400/30 flex flex-wrap items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-amber-400 text-black grid place-items-center font-black shrink-0">!</div>
                  <div className="flex-1 min-w-0 text-sm text-white/85">This is an older <b>demo preview</b>, not a real assessment of your speaking. Record a new session for evidence-based transcript feedback.</div>
                </div>
              )}
              {realReview && (()=>{
                const s = [
                  { k:"audio", v: realReview.audioScore },
                  { k:"video", v: realReview.videoScore },
                  { k:"transcript", v: realReview.transcriptScore },
                ].filter((item):item is {k:string;v:number}=>typeof item.v==="number")
                  .sort((a,b)=>a.v-b.v)[0] || {k:"transcript",v:0};
                const advice: Record<string,string> = {
                  audio: "your AUDIO scored lowest — this week drill the Pause Drill daily (Practice tab, 10 min). Kill 'umm' with 1.5s silence.",
                  video: "your VIDEO scored lowest — this week fix eye contact + gestures (Academy: Voice & Body Masterclass, lesson 4-5).",
                  transcript: "your STRUCTURE scored lowest — rewrite your last closing line in one sentence (Academy: 30-Day Game Plan, lesson 6).",
                };
                const allStrong = (realReview.audioScore ?? 0) >= 8 && (realReview.transcriptScore ?? 0) >= 8 && (realReview.videoScore == null || realReview.videoScore >= 8);
                const msg = allStrong
                  ? "The measured skills are strong — level up: pick a harder topic, speak 5 full minutes, and post it to the Community for peer feedback."
                  : `AI next step: ${advice[s.k]}`;
                return (
                  <div className="glass-card rounded-2xl p-4 border-violet-400/20 flex flex-wrap items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-white text-black grid place-items-center font-black shrink-0">AI</div>
                    <div className="flex-1 min-w-0 text-sm text-white/85">{msg}</div>
                    <span className="text-xs text-white/50">Fluency estimate {realReview.audioScore ?? "—"}/10 • Video {realReview.videoScore ?? "—"}/10 • Structure {realReview.transcriptScore ?? "—"}/10</span>
                  </div>
                );
              })()}
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {[
                  {id:"audio", label:"Audio Only", sub:"Fillers • Pace • Monotone"},
                  {id:"video", label:"Video Muted", sub:"Eye • Gestures • Posture"},
                  {id:"transcript", label:"Transcript", sub:"Structure • Vocab • Repetition"},
                ].map(t=>(
                  <button key={t.id} onClick={()=>setReviewTab(t.id as any)} className={`shrink-0 text-left px-4 py-3 rounded-2xl border transition min-w-[180px] ${reviewTab===t.id? "bg-white text-black border-white":"glass border-white/10 text-white"}`}>
                    <div className="text-sm font-black">{t.label}</div>
                    <div className={`text-xs ${reviewTab===t.id?"text-black/60":"text-white/50"}`}>{t.sub}</div>
                  </button>
                ))}
              </div>

              <div className="grid lg:grid-cols-[1.25fr_0.75fr] gap-6">
                <div className="glass-card rounded-[24px] p-5 md:p-6">
                  {reviewTab==="audio" && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold">Audio playback &amp; text-based fluency{localScan ? ` • ${localScan.words} words` : ""}</h3>
                        {realReview?.audioScore != null && <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500 text-white font-black">Transcript-derived estimate {realReview.audioScore}/10</span>}
                      </div>
                      {(previewUrl || latestRecordings[0]?.videoUrl) ? (
                        <video src={previewUrl || latestRecordings[0].videoUrl} controls className="w-full rounded-xl bg-black border border-white/10 max-h-[260px]"/>
                      ) : null}
                      {(localScan || realReview) ? (
                        <div className="grid sm:grid-cols-3 gap-3">
                          <div className={`rounded-2xl p-4 border ${(localScan?.fillers ?? realReview?.fillerCount ?? 0) >= 8 ? "bg-red-500/10 border-red-500/20":"bg-emerald-500/10 border-emerald-500/20"}`}>
                            <div className="text-xs font-bold tracking-widest opacity-60">Filler words</div>
                            <div className="text-xl font-black mt-1">{localScan?.fillers ?? realReview?.fillerCount ?? "—"}</div>
                            <div className="text-xs opacity-70 mt-1">{(localScan?.fillers ?? realReview?.fillerCount ?? 0) >= 8 ? "Fix: the Pause Drill" : "Under control"}</div>
                          </div>
                          <div className={`rounded-2xl p-4 border ${(localScan?.wpm ?? realReview?.paceWpm ?? 140) > 165 || (localScan?.wpm ?? realReview?.paceWpm ?? 140) < 115 ? "bg-amber-500/10 border-amber-500/20":"bg-emerald-500/10 border-emerald-500/20"}`}>
                            <div className="text-xs font-bold tracking-widest opacity-60">Pace</div>
                            <div className="text-xl font-black mt-1">{localScan?.wpm ?? realReview?.paceWpm ?? "—"} <span className="text-xs">wpm</span></div>
                            <div className="text-xs opacity-70 mt-1">Target 130–160</div>
                          </div>
                          <div className="rounded-2xl p-4 border bg-emerald-500/10 border-emerald-500/20">
                            <div className="text-xs font-bold tracking-widest opacity-60">AI audio score</div>
                            <div className="text-xl font-black mt-1">{realReview?.audioScore != null ? `${realReview.audioScore}/10` : "—"}</div>
                            <div className="text-xs opacity-70 mt-1">{realReview?.audioScore != null ? "From your Triple-Scan" : "Runs after 24h lock"}</div>
                          </div>
                        </div>
                      ) : (
                        <div className="glass rounded-2xl p-6 text-center text-sm text-white/60">No scan data yet — record a video in Studio. With Chrome/Edge your live transcript scores fillers + pace on-device, instantly.</div>
                      )}
                      {realReview?.aiFeedback ? (
                        <div className={`glass rounded-2xl p-4 ${mockScan? "border-amber-400/30" : isPro ? "border-violet-400/30" : ""}`}>
                          <div className="text-sm font-bold">{mockScan ? "Demo feedback (not real AI)" : isPro ? "AI Coach — advanced breakdown" : hasPlus ? "AI Coach — standard" : "AI Coach — brief"}</div>
                          <div className="text-sm text-white/70 mt-1 leading-relaxed whitespace-pre-line">{String(realReview.aiFeedback).slice(0, isPro ? 4000 : hasPlus ? 1800 : 600)}</div>
                          {mockScan && <div className="mt-2 text-xs text-amber-300">These numbers are demo estimates from a fixed template — add OPENAI_API_KEY in Vercel to get real transcription + real AI scoring.</div>}
                          <button onClick={()=>setActive("practice")} className="mt-3 px-4 py-2 rounded-full bg-white text-black text-xs font-bold">Practice this week's drill →</button>
                        </div>
                      ) : null}
                    </div>
                  )}
                  {reviewTab==="video" && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold">Video Muted — Body Language</h3>
                        {realReview?.videoScore != null && <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500 text-white font-black">AI score {realReview.videoScore}/10</span>}
                      </div>
                      {(previewUrl || latestRecordings[0]?.videoUrl) ? (
                        <video src={previewUrl || latestRecordings[0].videoUrl} muted controls className="w-full aspect-video rounded-xl bg-black border border-white/10"/>
                      ) : (
                        <div className="aspect-video rounded-xl bg-black border border-white/10 grid place-items-center">
                          <div className="text-center p-6 text-sm text-white/60">No recording yet — record in Studio, then watch muted: the body tells the truth when the words can't hide it.</div>
                        </div>
                      )}
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="glass rounded-2xl p-4"><div className="font-bold text-sm">Eyes</div><div className="text-xs text-white/60 mt-1">Hold the lens through whole thoughts. Mute-watch tip: a dot beside the lens until the habit forms.</div></div>
                        <div className="glass rounded-2xl p-4"><div className="font-bold text-sm">Hands & posture</div><div className="text-xs text-white/60 mt-1">Count-container-beat gestures in the frame box. Still base between gestures.</div></div>
                      </div>
                      {realReview?.videoScore == null && (
                        <div className="text-xs text-white/40 text-center">This review did not measure eye contact, gestures or posture from video. Use the playback tips here for self-review; automated video scoring is not yet available.</div>
                      )}
                    </div>
                  )}
                  {reviewTab==="transcript" && (()=>{
                    const t = (transcript || latestRecordings[0]?.transcript || "") as string;
                    const tWords = t ? t.split(/\s+/).filter(Boolean).length : 0;
                    const tFillers = t ? (t.match(/\b(um+|uh+|hmm+|like|you know|basically|actually|literally|sort of|kind of)\b/gi) || []).length : 0;
                    const tRepeated = t ? (t.match(/\b(\w+)\b(?=.*\b\1\b)/gi) || []).length : 0;
                    return (
                    <div className="space-y-4">
                      <h3 className="font-bold">Transcript — Structure</h3>
                      {t ? (
                        <>
                          <div className="rounded-xl bg-black border border-white/10 p-4 font-mono text-xs leading-relaxed text-white/80 whitespace-pre-line max-h-[300px] overflow-auto">{t}</div>
                          <div className="flex flex-wrap gap-2">
                            <span className={`px-3 py-1.5 rounded-full border text-xs font-bold ${tFillers>=8 ? "bg-red-500/15 border-red-500/20 text-red-300":"bg-emerald-500/15 border-emerald-500/20 text-emerald-300"}`}>{tFillers} filler words</span>
                            <span className="px-3 py-1.5 rounded-full glass border-white/10 text-xs font-bold text-white/70">{tWords} words</span>
                            <span className="px-3 py-1.5 rounded-full glass border-white/10 text-xs font-bold text-white/70">{tRepeated} repeated word uses</span>
                          </div>
                          <div className="glass rounded-xl p-3 text-xs text-white/60">Structure check: underline your main claim, bracket each point, confirm each has one concrete detail. Rewrite the closing line to echo the claim.</div>
                        </>
                      ) : (
                        <div className="glass rounded-2xl p-6 text-center text-sm text-white/60">No transcript yet — record in Chrome/Edge for a live on-device transcript, or transcripts arrive with Whisper once OPENAI_API_KEY is set.</div>
                      )}
                    </div>
                    );
                  })()}
                </div>

                <div className="space-y-4">
                  <div className="glass-card rounded-2xl p-5 border-amber-400/20">
                    <div className="text-xs font-black tracking-widest text-amber-300">YOUR WEAKNESSES • FOCUS 1/WEEK</div>
                    <div className="mt-4 space-y-3">
                      {(realReview || localScan) ? (()=>{
                        const channels = [
                          { w: "Fillers", s: realReview?.fillerCount ?? (localScan?.fillers ?? null), isScore: false, fix: "the Pause Drill" },
                          { w: "Pace", s: realReview?.paceWpm ?? (localScan?.wpm ?? null), isScore: false, fix: "the 130-160 band" },
                          { w: "Audio (AI)", s: realReview?.audioScore ?? null, isScore: true, fix: "pause + clarity" },
                          { w: "Video (AI)", s: realReview?.videoScore ?? null, isScore: true, fix: "eyes + gestures" },
                          { w: "Structure (AI)", s: realReview?.transcriptScore ?? null, isScore: true, fix: "claim + proof + close" },
                        ].filter((c)=> c.s !== null)
                         .sort((a,b)=> (a.isScore ? a.s : (a.w==="Fillers" ? (a.s!>=8?0:10-a.s!) : 5)) - (b.isScore ? b.s : (b.w==="Fillers" ? (b.s!>=8?0:10-b.s!) : 5)))
                         .slice(0, 4);
                        if(channels.length===0) return <div className="glass rounded-xl p-3 text-sm text-white/60">All scans strong — pick a harder topic for your next recording.</div>;
                        return channels.map((c,i)=>(
                          <div key={c.w} className="flex items-center gap-3 glass rounded-xl p-3">
                            <span className={`w-10 h-10 rounded-xl ${i===0? "bg-red-500":"bg-amber-500"} text-white grid place-items-center font-black text-xs`}>W{i+1}</span>
                            <div className="flex-1 min-w-0"><div className="text-sm font-bold leading-none">{c.w}{c.isScore? ` — ${c.s}/10` : ` — ${c.s}${c.w==="Pace"?" wpm":""}`}</div><div className="text-xs text-white/50">Fix: {c.fix}</div></div>
                          </div>
                        ));
                      })() : (
                        <div className="glass rounded-xl p-3 text-sm text-white/60">No weaknesses yet — complete a scan (record in Studio) and they appear here, ranked by impact.</div>
                      )}
                    </div>
                    <button onClick={()=>setActive("practice")} className="mt-4 w-full py-2.5 rounded-xl bg-white text-black font-bold text-sm">Open this week's drill →</button>
                  </div>
                  <div className="glass-card rounded-2xl p-5">
                    <div className="font-bold text-sm">Effort Tracker</div>
                    <div className="mt-3 grid grid-cols-6 gap-1.5">
                      {Array.from({length:30}).map((_,i)=>(
                        <div key={i} className={`aspect-square grid place-items-center rounded-lg text-[10px] font-bold border ${activeDaySet.has(i+1) ? "bg-emerald-500 text-white border-emerald-400" : practiceDayNo===i+1 ? "bg-white text-black border-white" : "glass border-white/10 text-white/40"}`}>{i+1}</div>
                      ))}
                    </div>
                    <div className="mt-2 flex justify-between text-xs text-white/50"><span>Effort over outcome</span><span>{activeDaySet.size}/30 days practiced</span></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PRACTICE */}
          {active==="practice" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-[28px] font-bold">Practice <span className="text-gradient-gold">• Dojo</span></h2>
                <div className="hidden lg:block"><CharacterPractice/></div>
              </div>
              <SimulationCoach focus={trainingPriority.label} track={profileData?.track || (session?.user as any)?.track || "career"} onStart={(prompt)=>{ setTopic(prompt); setActive("studio"); }} />
              <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-6">
                <div className="glass-card rounded-[24px] p-6">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-black tracking-widest text-white/60">WEEK {currentWeekNo} • {trainingPriority.label.toUpperCase()}</div>
                    {firstRec && <span className="text-xs px-3 py-1 rounded-full bg-violet-600 text-white font-bold">Day {practiceDayNo}/30</span>}
                  </div>
                  <h3 className="mt-3 text-xl font-bold">Drill: {trainingPriority.label}</h3>
                  <p className="text-sm text-white/60 mt-1">{trainingPriority.drill}</p>
                  <div className="mt-5 grid sm:grid-cols-3 gap-3">
                    {[
                      {t:"Take 1", d:"Record the drill", prompt:`Practice take 1: ${trainingPriority.label}. Record 60-90s aloud.`},
                      {t:"Take 2", d:"Beat your numbers", prompt:`Practice take 2: ${trainingPriority.label}. Improve one measurable behavior from take 1 and record again.`},
                      {t:"Take 3", d:"Lock the habit", prompt:`Practice take 3: ${trainingPriority.label}. Final take — make the new behavior feel automatic under the same prompt.`},
                    ].map(s=>(
                      <div key={s.t} className="glass rounded-2xl p-4 text-center">
                        <div className="w-10 h-10 rounded-xl bg-white text-black mx-auto grid place-items-center font-black">▶</div>
                        <div className="mt-2 text-xs font-bold">{s.t}</div>
                        <div className="text-[10px] text-white/50 mt-0.5">{s.d}</div>
                        <button onClick={()=>{ setTopic(s.prompt); setActive("studio"); }} className="mt-2 w-full py-1.5 rounded-full bg-white text-black text-xs font-bold">Start →</button>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 glass rounded-2xl p-4 flex items-center gap-4">
                    <div className="flex-1"><div className="text-sm font-bold">Today: {formatTime(todayRecSec)} recorded</div><div className="text-xs text-white/60">Target: 10 mins • 3 takes</div></div>
                    <div className="text-right">
                      <div className="text-2xl font-black">{Math.min(100, Math.round(todayRecSec/600*100))}%</div>
                      <div className={`text-xs font-bold ${todayRecSec>=600 ? "text-emerald-400" : "text-white/50"}`}>{todayRecSec>=600 ? "Target hit ✓" : "of today's 10 min"}</div>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="glass-card rounded-2xl p-5">
                    <div className="font-bold text-sm">Your 30-Day Calendar</div>
                    <div className="mt-3 grid grid-cols-7 gap-1.5 text-center text-xs">
                      {["M","T","W","T","F","S","S"].map((d,i)=> <div key={`${d}-${i}`} className="text-white/40 font-bold py-1">{d}</div>)}
                      {Array.from({length:30}).map((_,i)=>(
                        <div key={i} className={`aspect-square grid place-items-center rounded-lg text-xs font-bold border ${activeDaySet.has(i+1)? "bg-emerald-500 text-white border-emerald-400": practiceDayNo===i+1? "bg-white text-black border-white": "glass border-white/10 text-white/60"}`}>{i+1}</div>
                      ))}
                    </div>
                    <div className="mt-2 text-xs text-white/50 text-center">{activeDaySet.size}/30 days practiced — green = a recording that day</div>
                  </div>
                  <div className="glass-card rounded-2xl p-5 border-violet-400/20">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-sm">Practice together <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-violet-600 text-white font-black align-middle">LIVE</span></div>
                      {peer?.state==="matched" && peer?.timeLeft!==null && peer?.timeLeft!==undefined ? (
                        <span className="text-xs font-black px-2.5 py-1 rounded-full bg-white text-black">{Math.floor(peer.timeLeft/60)}:{String(peer.timeLeft%60).padStart(2,"0")} left</span>
                      ) : peer?.state==="matched" ? (
                        <span className="text-xs font-black px-2.5 py-1 rounded-full bg-emerald-500 text-white">{Math.floor((peer.elapsed||0)/60)}:{String((peer.elapsed||0)%60).padStart(2,"0")}</span>
                      ) : (
                        <span className="text-xs px-2 py-1 rounded-full glass">{peer?.waitingCount ? `${peer.waitingCount} in queue` : "Voice rooms"}</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-white/60">
                      {sessionTier==="free" ? "3 minutes/day peer speaking." : sessionTier==="plus" ? "15 minutes/day peer speaking." : "Unlimited peer speaking + chat."}
                    </p>
                    {peer?.state==="matched" ? (
                      <div className="mt-3 space-y-3">
                        <div className="flex items-center gap-3 glass rounded-xl p-3">
                          {peer.partner?.image ? <img src={peer.partner.image} className="w-9 h-9 rounded-full"/> : <div className="w-9 h-9 rounded-full bg-white text-black grid place-items-center font-black text-sm">{avatarOf(peer.partner?.name)}</div>}
                          <div className="flex-1 min-w-0"><div className="text-sm font-bold truncate">{peer.partner?.name || "Peer"}</div><div className="text-xs text-white/50">Connected — speak English only, 50/50 airtime</div></div>
                          <button disabled={peerBusy} onClick={leavePeer} className="px-3 py-1.5 rounded-full glass text-xs font-bold">Leave</button>
                        </div>
                        <div className="glass rounded-xl p-3 text-xs text-amber-300 border-amber-400/20">Suggested opener: “What are you practicing today — and why?”</div>
                        {peer?.chatEnabled ? (
                          <div className="space-y-2">
                            <div className="max-h-32 overflow-y-auto space-y-1.5">
                              {(peer.messages||[]).map((m:any)=>(
                                <div key={m.id} className={`text-xs px-2.5 py-1.5 rounded-xl max-w-[85%] ${m.userId===(session?.user as any)?.id ? "ml-auto bg-white text-black" : "bg-white/10 text-white/85"}`}>{m.text}</div>
                              ))}
                            </div>
                            <div className="flex gap-2">
                              <input value={peerInput} onChange={e=>setPeerInput(e.target.value)} onKeyDown={e=>{ if(e.key==="Enter") sendPeerMsg(); }} placeholder="Message your peer…" className="flex-1 glass rounded-full px-3 py-2 text-xs bg-white/[0.06] border-white/10 outline-none focus:border-white/20"/>
                              <button onClick={sendPeerMsg} className="px-4 py-2 rounded-full bg-white text-black text-xs font-black">Send</button>
                            </div>
                          </div>
                        ) : (
                          <button onClick={()=>triggerPaywall("peer-chat")} className="w-full py-2 rounded-xl glass text-xs font-bold text-white/80">💬 Peer chat starts at Pro — compare plans</button>
                        )}
                      </div>
                    ) : peer?.state==="waiting" ? (
                      <div className="mt-3 space-y-3">
                        <div className="glass rounded-xl p-3 text-center"><div className="text-sm font-bold animate-pulse">Looking for a practice partner…</div><div className="text-xs text-white/50 mt-1">You'll be matched automatically — keep this tab open</div></div>
                        <button disabled={peerBusy} onClick={leavePeer} className="w-full py-2 rounded-xl glass text-xs font-bold">Leave queue</button>
                      </div>
                    ) : peer?.state==="limit" ? (
                      <div className="mt-3 space-y-3">
                        <div className="glass rounded-xl p-3 text-center text-xs text-white/70">{peer.message}</div>
                        <button onClick={()=>triggerPaywall("peer-limit")} className="w-full py-2.5 rounded-xl bg-white text-black text-xs font-black">Increase peer-practice limit</button>
                      </div>
                    ) : peer?.state==="ended" ? (
                      <div className="mt-3 space-y-3">
                        <div className="glass rounded-xl p-3 text-center text-xs text-white/70">{peer.message}</div>
                        <button disabled={peerBusy} onClick={joinPeer} className="w-full py-2 rounded-xl bg-white text-black text-xs font-black">Rejoin queue</button>
                      </div>
                    ) : (
                      <div className="mt-3 space-y-3">
                        {status!=="authenticated" ? (
                          <button onClick={()=>{ setAuthMode("signin"); setShowAuth(true); }} className="w-full py-2.5 rounded-xl bg-white text-black text-xs font-black">Sign in to practice with peers</button>
                        ) : (
                          <button disabled={peerBusy} onClick={joinPeer} className="w-full py-2.5 rounded-xl bg-white text-black text-xs font-black disabled:opacity-60">{peerBusy ? "Joining…" : "Join the queue — get matched"}</button>
                        )}
                        <div className="text-[11px] text-white/40 text-center">Voice via your device • be kind • English preferred</div>
                      </div>
                    )}
                  </div>
                  <div className="glass-card rounded-2xl p-5">
                    <div className="font-bold text-sm">Solo Practice (No partner needed)</div>
                    <ul className="mt-3 space-y-2 text-xs text-white/70 list-disc list-inside">
                      <li>Shadow a TED talk: pause & mimic intonation</li>
                      <li>Record voice note to future self — playback tomorrow</li>
                      <li>1-min “explain to a 10-year-old” daily</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ACADEMY */}
          {active==="academy" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <h2 className="font-serif text-[28px] font-bold">Academy <span className="text-gradient-neon">• Learn</span></h2>
                <div className="flex gap-2">
                  <span className="glass rounded-full px-3 py-1.5 text-xs font-bold">Free starter • Plus standard • Pro full</span>
                  <button onClick={()=>triggerPaywall("academy")} className="px-4 py-2 rounded-full bg-white text-black text-sm font-bold">Compare access</button>
                </div>
              </div>
              <section aria-label="Real-world speaking labs" className="rounded-[24px] border border-cyan-400/20 bg-gradient-to-br from-cyan-400/10 via-white/[0.03] to-violet-400/10 p-5 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-black uppercase tracking-widest text-cyan-300">Practice first • Real-world results</span>
                    <h3 className="mt-2 text-xl md:text-2xl font-bold">Solve a speaking problem today</h3>
                    <p className="mt-2 text-sm text-white/70 max-w-2xl">Each lab gives you a real-life situation, a 60–90 second deliverable, and a measurable rubric. Record your response in Studio, review it, and repeat until you meet the criteria.</p>
                  </div>
                  <span className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/65">4 applied labs</span>
                </div>
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  {[
                    {tag:"CAREER",title:"Answer the hardest interview question",time:"90 sec",problem:"You sound generic when asked: Why should we hire you?",prompt:"You are in a real job interview. Answer: Why should we hire you? Make one specific claim, prove it with a concrete situation and result, then explain the value you would bring. Speak naturally without reading.",checks:["Specific strength in the first 15 seconds","One real example with an outcome","Clear final value statement"]},
                    {tag:"WORK",title:"Deliver a difficult project update",time:"60 sec",problem:"Meetings become confusing when news is uncomfortable.",prompt:"Your project is two weeks behind schedule. Give your manager a 60-second spoken update: state the delay in your first sentence, explain the impact, propose one recovery action, and make a specific request.",checks:["Bad news stated directly","Recovery plan is actionable","Ends with a clear request"]},
                    {tag:"SOCIAL",title:"Keep a conversation going",time:"60 sec",problem:"You freeze after small talk or give one-word answers.",prompt:"Imagine you have just met someone at an event. Tell a short story about a hobby or experience, ask one open-ended question, then respond to an imagined follow-up with a relevant detail. Keep it conversational.",checks:["One vivid personal detail","Open-ended question, not yes/no","A natural follow-up"]},
                    {tag:"CREATOR",title:"Explain a complex idea simply",time:"60 sec",problem:"People lose interest before you reach the point.",prompt:"Explain to a beginner how AI language models generate responses. In 60 seconds: begin with a surprising hook, give a simple everyday analogy, avoid unnecessary jargon, and finish with one useful takeaway.",checks:["Hook in the first 10 seconds","One simple analogy","One memorable takeaway"]},
                  ].map(lab=>(
                    <div key={lab.tag} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                      <div className="flex justify-between items-center gap-2"><span className="text-[10px] font-black tracking-widest text-cyan-300">{lab.tag} LAB</span><span className="text-xs text-white/50">{lab.time}</span></div>
                      <h4 className="mt-2 font-bold text-base">{lab.title}</h4>
                      <p className="mt-1 text-sm text-white/60">{lab.problem}</p>
                      <div className="mt-3 text-xs font-bold text-white/80">Evidence checklist</div>
                      <ul className="mt-2 space-y-1.5">{lab.checks.map(item=><li key={item} className="flex gap-2 text-xs text-white/70"><span className="text-emerald-300">□</span>{item}</li>)}</ul>
                      <button onClick={()=>{setTopic(lab.prompt);setActive("studio");}} className="mt-4 w-full rounded-xl bg-white px-4 py-2.5 text-sm font-black text-black hover:bg-cyan-100 transition">Record this scenario →</button>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs text-white/50">How to measure improvement: record a first attempt, review using the three checkpoints, then record a second attempt. These checklists are self-assessment guides, not automatic AI scores.</p>
              </section>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {courses.length===0 && (
                  <div className="glass-card rounded-2xl p-8 text-center"><div className="text-sm text-white/60">Courses are loading — refresh in a moment.</div></div>
                )}
                {courses.map((c:any)=>(
                  <div key={c.slug || c.t} className="group glass-card rounded-2xl overflow-hidden">
                    <div className="h-36 relative overflow-hidden">
                      <img src={c.image || c.img} className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500" alt={c.title || c.t}/>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"/>
                      {c.locked && <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] grid place-items-center"><span className="px-3 py-1.5 rounded-full bg-amber-400 text-black text-xs font-black">◆ {String(c.minPlan||"plus").toUpperCase()} LOCKED</span></div>}
                      <span className={`absolute top-3 left-3 text-xs px-2.5 py-1 rounded-full font-bold ${c.free? "bg-emerald-500 text-white":"bg-white text-black"}`}>{c.free? "FREE":String(c.minPlan||"plus").toUpperCase()}</span>
                    </div>
                    <div className="p-4">
                      <div className="font-bold text-sm leading-tight">{c.title || c.t}</div>
                      <div className="text-xs text-white/50 mt-1">{c.duration || c.l}</div>
                      <button onClick={()=> { setOpenCourse(c); setOpenLesson(null); setDoneIds(prev=>Array.from(new Set([...(prev||[]), ...((c as any).doneLessonIds||[])]))); }} className={`mt-3 w-full py-2 rounded-xl font-bold text-sm ${ !c.locked ? "bg-white text-black":"glass border-cyan-400/30 text-cyan-100"}`}>{!c.locked ? "Open course →":"Preview 3 free lessons →"}</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COMMUNITY */}
          {active==="community" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-serif text-[28px] font-bold">Community <span className="text-gradient-gold">• Open</span></h2>
                  <p className="text-sm text-white/60 mt-1">Share progress videos • Get peer + coach feedback • Weekly challenges</p>
                </div>
                <button onClick={async()=>{
                  if(status!=="authenticated"){ setAuthMode("signin"); setShowAuth(true); return; }
                  const content=prompt("Share your progress with the community:");
                  if(!content?.trim()) return;
                  const r=await fetch("/api/community",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({content:content.trim()})});
                  const j=await r.json().catch(()=>({}));
                  if(r.ok){ setFeed(prev=>[j.post,...prev]); setToast("Posted ✓"); setTimeout(()=>setToast(null),2000); }
                  else { setToast(j.error||"Could not post"); setTimeout(()=>setToast(null),3000); }
                }} className="px-5 py-2.5 rounded-full bg-white text-black font-bold text-sm">+ Share Progress</button>
              </div>
              <div className="hidden lg:flex justify-end -mt-2"><CharacterCommunity/></div>
              {feed.length===0 ? (
                <div className="glass-card rounded-2xl p-10 text-center">
                  <div className="text-4xl">🌱</div>
                  <div className="mt-3 font-bold">No posts yet</div>
                  <div className="mt-1 text-sm text-white/60">{status!=="authenticated" ? "Sign in to see the community feed." : "Be the first — share what you practiced today."}</div>
                </div>
              ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {feed.map((p:any)=>(
                  <div key={p.id} className="glass-card rounded-2xl overflow-hidden">
                    <div className="h-44 relative overflow-hidden bg-black">
                      {p.videoUrl ? (
                        <img src={p.videoUrl} className="w-full h-full object-cover"/>
                      ) : (
                        <div className="w-full h-full grid place-items-center bg-gradient-to-br from-violet-600/40 to-indigo-600/20"><span className="text-4xl">🎙</span></div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"/>
                      {p.day ? <span className="absolute bottom-3 left-3 text-xs px-2 py-1 rounded-full bg-black/60 backdrop-blur text-white/90 border border-white/10">Day {p.day}</span> : null}
                    </div>
                    <div className="p-4">
                      <div className="flex items-center gap-2">
                        {p.user?.image ? <img src={p.user.image} className="w-7 h-7 rounded-full"/> : <div className="w-7 h-7 rounded-full bg-white text-black grid place-items-center text-xs font-black">{avatarOf(p.user?.name)}</div>}
                        <span className="text-xs font-bold">{p.user?.name || "Member"}{p.day ? ` • Day ${p.day}` : ""}</span>
                        <span className="ml-auto text-xs text-white/40">{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : ""}</span>
                      </div>
                      <div className="mt-2 text-sm leading-relaxed text-white/85">{p.content}</div>
                      <div className="mt-3 flex items-center gap-3 text-xs text-white/50">
                        <span>♡ {p.likes||0}</span><span>💬 {(p.comments||[]).length}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              )}
            </div>
          )}

          {/* MESSAGES */}
          {active==="messages" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-[28px] font-bold">Messages <span className="text-gradient-neon">• Private</span></h2>
                <span className="glass rounded-full px-3 py-1.5 text-xs font-bold border-emerald-400/20 text-emerald-300">E2E encrypted • Moderated</span>
              </div>
              <div className="grid lg:grid-cols-[340px_1fr] gap-4 h-[560px]">
                <div className="glass-card rounded-2xl p-3 flex flex-col overflow-hidden">
                  <div className="flex items-center gap-2 p-2">
                    <input placeholder="Search conversations..." className="flex-1 glass rounded-full px-4 py-2 text-sm bg-white/[0.06] border-white/10 placeholder:text-white/40 outline-none focus:border-white/20"/>
                  </div>
                  <div className="mt-2 space-y-1 overflow-y-auto pr-1">
                    <div className="glass rounded-xl p-6 text-center">
                      <div className="text-3xl">✉</div>
                      <div className="mt-2 text-sm font-bold">No conversations yet</div>
                      <div className="mt-1 text-xs text-white/60 leading-relaxed">{status!=="authenticated" ? "Sign in to message." : isPro ? "Your private chats will appear here." : "Private 1:1 chat is a Pro feature — upgrade to start messaging."}</div>
                    </div>
                  </div>
                  <div className="mt-auto pt-3 border-t border-white/10">
                    <div className="glass rounded-xl p-3 flex items-start gap-2">
                      <span className="text-amber-300 mt-0.5">🛡</span>
                      <div className="text-xs leading-relaxed text-white/60"><b className="text-white">Safe space:</b> Vulgar, sexual, harassment auto-blocked. 3 strikes = ban. Be kind, be constructive.</div>
                    </div>
                  </div>
                </div>
                <div className="glass-card rounded-2xl flex flex-col overflow-hidden">
                  <div className="p-4 flex items-center gap-3 border-b border-white/10">
                    <div className="w-9 h-9 rounded-full bg-white/10 grid place-items-center font-black">?</div>
                    <div><div className="font-bold text-sm">No conversation selected</div><div className="text-xs text-white/50">Your chats will open here</div></div>
                  </div>
                  <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-black/20 grid place-items-center">
                    <div className="text-center max-w-[280px]">
                      <div className="text-sm font-bold">Nothing here yet</div>
                      <div className="mt-1 text-xs text-white/60 leading-relaxed">Start a private chat from a community post or your practice pod. All chats are scanned for vulgar/sexual/harassment — 3 strikes = ban.</div>
                    </div>
                  </div>
                  <div className="p-3 border-t border-white/10 flex gap-2">
                    <input placeholder={isPro? "Type a message... be kind and specific":"Pro to message privately → Upgrade"} disabled={!isPro} className="flex-1 glass rounded-full px-4 py-2.5 text-sm bg-white/[0.06] border-white/10 placeholder:text-white/40 outline-none disabled:opacity-60"/>
                    <button onClick={()=> isPro ? setToast("Sent!") : triggerPaywall("messages")} className="px-5 py-2.5 rounded-full bg-white text-black font-bold text-sm">{isPro? "Send":"🔒"}</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PROFILE */}
          {active==="profile" && (
            <div className="space-y-6 max-w-[900px]">
              <h2 className="font-serif text-[28px] font-bold">Profile <span className="text-white/50">• Billing & Settings</span></h2>
              <div className="grid md:grid-cols-[1.1fr_0.9fr] gap-6">
                <div className="glass-card rounded-2xl p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-[72px] h-[72px] rounded-2xl p-[3px] shrink-0" style={{background:`conic-gradient(#f59e0b ${status==="authenticated"?(profileData?.completion??0):0}%, rgba(255,255,255,0.12) 0)`}}>
                      {session?.user?.image ? (
                        <img src={session.user.image} className="w-full h-full rounded-2xl object-cover"/>
                      ) : (
                        <div className="w-full h-full rounded-2xl bg-[#0A0A0F] text-white grid place-items-center text-2xl font-black">{avatarOf(session?.user?.name||session?.user?.email)}</div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-lg leading-none">{status==="authenticated" ? myName : "Not signed in"}</div>
                      <div className="text-sm text-white/60">{status==="authenticated" ? session?.user?.email : "Sign in to see your profile"}</div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${sessionTier!=="free" ? "bg-amber-400 text-black":"glass text-white"}`}>{sessionTier!=="free" ? `◆ ${tierLabel}` : "FREE"}</span>
                        <span className="text-xs px-2.5 py-1 rounded-full glass">Level {status==="authenticated" ? myLevel : "—"} • {status==="authenticated" ? myXp.toLocaleString() : 0} XP</span>
                        {status==="authenticated" && (
                          <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${(profileData?.completion??0)>=100? "bg-emerald-500 text-white":"bg-violet-600 text-white"}`}>{profileData?.completion??0}% complete</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                    <div className="glass rounded-xl p-3"><div className="text-lg font-black">{status==="authenticated" ? myRecordings.length : 0}</div><div className="text-xs text-white/50">Records</div></div>
                    <div className="glass rounded-xl p-3"><div className="text-lg font-black">{status==="authenticated" ? myStreak : 0}</div><div className="text-xs text-white/50">Day streak</div></div>
                    <div className="glass rounded-xl p-3"><div className="text-lg font-black">{status==="authenticated" ? (avgScore!=null ? avgScore.toFixed(1) : "—") : "—"}</div><div className="text-xs text-white/50">Avg score</div></div>
                  </div>
                  <div className="mt-6 space-y-2">
                    <div className="flex justify-between text-sm"><span className="text-white/60">Email</span><span className="font-medium">{status==="authenticated" ? session?.user?.email : "—"}</span></div>
                    <div className="flex justify-between text-sm"><span className="text-white/60">Password</span><Link href="/forgot-password" className="text-xs px-3 py-1 rounded-full glass">Change</Link></div>
                    <div className="flex justify-between text-sm"><span className="text-white/60">Two-factor</span><span className="text-white/50 text-xs font-bold">Set up in Security</span></div>
                    <div className="flex justify-between text-sm items-center"><span className="text-white/60">Email reminders</span>
                      <button disabled={avatarBusy} onClick={toggleReminders} className={`text-xs px-3 py-1 rounded-full font-bold transition ${(profileData?.reminderOptIn !== false) ? "bg-emerald-500 text-white":"glass text-white/60"}`}>{(profileData?.reminderOptIn !== false) ? "ON" : "OFF"}</button>
                    </div>
                  </div>
                  {status==="authenticated" && (
                  <div className="mt-6">
                    {!profileEdit ? (
                      <button onClick={()=>setProfileEdit(true)} className="px-4 py-2 rounded-full bg-white text-black text-xs font-bold">✎ Edit profile {(profileData?.completion??0)<100 ? "— complete yours" : ""}</button>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div><label className="text-xs text-white/50">Full name</label><input value={pfName} onChange={e=>setPfName(e.target.value)} className="mt-1 w-full glass rounded-xl px-3 py-2.5 text-sm bg-white/[0.06] border-white/10 outline-none focus:border-white/20"/></div>
                          <div><label className="text-xs text-white/50">Mobile number</label><input value={pfPhone} onChange={e=>setPfPhone(e.target.value.replace(/\D/g,"").slice(0,15))} inputMode="numeric" placeholder="10-digit mobile" className="mt-1 w-full glass rounded-xl px-3 py-2.5 text-sm bg-white/[0.06] border-white/10 outline-none focus:border-white/20"/></div>
                          <div><label className="text-xs text-white/50">Birth date</label><input type="date" value={pfBirth} onChange={e=>setPfBirth(e.target.value)} className="mt-1 w-full glass rounded-xl px-3 py-2.5 text-sm bg-white/[0.06] border-white/10 outline-none focus:border-white/20"/></div>
                          <div><label className="text-xs text-white/50">Address</label><input value={pfAddress} onChange={e=>setPfAddress(e.target.value)} placeholder="City, State" className="mt-1 w-full glass rounded-xl px-3 py-2.5 text-sm bg-white/[0.06] border-white/10 outline-none focus:border-white/20"/></div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="text-xs text-white/50">Profile picture:</label>
                          <label className="px-3 py-1.5 rounded-full glass text-xs font-bold cursor-pointer">{avatarBusy? "Uploading…":"Upload photo"}<input type="file" accept="image/*" className="hidden" onChange={e=>{ const f=e.target.files?.[0]; if(f) uploadAvatar(f); }}/></label>
                          <span className="text-[11px] text-white/40">png/jpg/webp • max 2MB</span>
                        </div>
                        <div className="flex gap-2">
                          <button disabled={avatarBusy} onClick={saveProfile} className="px-5 py-2 rounded-full bg-white text-black text-xs font-black disabled:opacity-60">{avatarBusy? "Saving…":"Save profile"}</button>
                          <button onClick={()=>setProfileEdit(false)} className="px-4 py-2 rounded-full glass text-xs font-bold">Cancel</button>
                        </div>
                      </div>
                    )}
                  </div>
                  )}
                  <div className="mt-6 flex flex-wrap gap-2">
                    {status==="authenticated" ? (
                      <>
                        <button onClick={()=> signOut({ callbackUrl: "/" })} className="flex-1 min-w-[120px] py-2.5 rounded-xl glass text-sm font-bold">⏻ Log out</button>
                        <button onClick={async()=>{ if(!confirm("Sign out on all devices?")) return; await fetch("/api/auth/sessions/revoke",{method:"POST"}); await signOut({callbackUrl:"/"}); }} className="flex-1 min-w-[160px] py-2.5 rounded-xl glass text-sm font-bold">Sign out all devices</button>
                      </>
                    ) : (
                      <>
                        <button onClick={()=>{ setAuthMode("signin"); setShowAuth(true); }} className="flex-1 min-w-[120px] py-2.5 rounded-xl bg-white text-black text-sm font-black">Log in</button>
                        <button onClick={()=>{ setAuthMode("signup"); setShowAuth(true); }} className="flex-1 min-w-[120px] py-2.5 rounded-xl glass text-sm font-bold">Sign up</button>
                      </>
                    )}
                  </div>
                </div>
                <div className="space-y-4">
                  <div className={`rounded-2xl p-[1px] ${sessionTier!=="free" ? "bg-gradient-to-br from-amber-400 to-violet-500":"bg-white/10"}`}>
                    <div className="rounded-2xl bg-[#0A0A0F] p-5">
                      <div className="flex items-center justify-between">
                        <div className="font-black tracking-widest text-sm">CURRENT PLAN</div>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-black ${sessionTier!=="free" ? "bg-emerald-500 text-white":"bg-white/10 text-white"}`}>{tierLabel}</span>
                      </div>
                      <div className="mt-2 text-2xl font-black">{sessionTier==="free" ? "₹0 forever" : tierLabel}</div>
                      <ul className="mt-3 space-y-1.5 text-sm text-white/70">
                        <li>✓ {planEntitlements.tripleScansPerMonth} full Triple Scans / month</li>
                        <li>✓ {planEntitlements.peerSecondsPerDay===null ? "Unlimited peer speaking" : `${Math.floor(planEntitlements.peerSecondsPerDay/60)} min/day peer speaking`}</li>
                        <li>✓ Academy: {planEntitlements.academyLevel}</li>
                        <li>✓ {planEntitlements.peerChat ? "Peer/private chat included" : "Standard Community included"}</li>
                      </ul>
                      <div className="mt-4 space-y-2">
                        <button onClick={()=>triggerPaywall("profile")} className="w-full py-3 rounded-xl bg-white text-black font-black">Compare / Change Plan</button>
                        {sessionTier !== "lifetime" && (
                          <button onClick={()=>{ setSelectedTier("lifetime"); setShowPaywall(true); }} className="w-full py-2.5 rounded-xl glass font-black text-sm">View Pro Lifetime — ₹5,999</button>
                        )}
                        {sessionTier!=="free" && (
                          <a href="mailto:xasancobalt@gmail.com?subject=LINGAUX%20billing%20request" className="block w-full py-2.5 rounded-xl glass font-bold text-sm text-center hover:bg-white/10 transition">Billing support</a>
                        )}
                      </div>
                      <div className="mt-3 text-xs text-white/40 text-center">PayU (India) • PayPal (Global)</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Bottom nav mobile */}
      <div className="xl:hidden fixed bottom-0 inset-x-0 z-30 glass-strong border-t border-white/10">
        <div className="grid grid-cols-6 gap-1 px-2 py-2">
          {tabs.slice(0,5).map(t=>(
            <button key={t.id} onClick={()=>setActive(t.id)} className={`flex flex-col items-center gap-1 py-1.5 rounded-xl ${active===t.id? "bg-white text-black":"text-white/60"}`}>
              <span className="text-[16px] leading-none">{t.icon}</span>
              <span className="text-[10px] font-bold leading-none">{t.label}</span>
            </button>
          ))}
          <button onClick={()=> status==="authenticated" ? setActive("profile") : setShowAuth(true)} className={`flex flex-col items-center gap-1 py-1.5 rounded-xl ${active==="profile"&&status==="authenticated" ? "bg-white text-black":"text-white/60"}`}>
            <span className="text-[16px] leading-none">{status==="authenticated" ? "◐" : "👤"}</span>
            <span className="text-[10px] font-bold leading-none">{status==="authenticated" ? "Account" : "Join"}</span>
          </button>
        </div>
      </div>

      {/* AUTH MODAL */}
      {showAuth && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={()=>setShowAuth(false)}/>
          <div className="relative w-full max-w-[440px] glass-strong rounded-[24px] overflow-hidden border-white/15 shadow-2xl">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-600/10 via-transparent to-amber-500/10 pointer-events-none"/>
            <div className="relative p-6">
              <div className="flex items-start justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-white text-black grid place-items-center font-black">LINGAUX</div>
                  <h3 className="mt-3 font-serif text-2xl font-bold leading-none">{authMode==="otp" ? "Email code" : authMode==="signup" ? "Create your LINGAUX" : "Welcome back"}</h3>
                  <p className="text-sm text-white/60 mt-1">{authMode==="otp" ? "6-digit code, no password needed" : authMode==="signup" ? "Free to start • No card needed" : "Sign in to continue your streak"}</p>
                </div>
                <button onClick={()=>setShowAuth(false)} className="w-8 h-8 rounded-full glass grid place-items-center">✕</button>
              </div>

              {["google","apple","linkedin"].some(p=>authProviders.includes(p)) && (
              <div className="mt-5 flex gap-2">
                {[
                  {k:"Google", sub:"One tap", id:"google"},
                  {k:"Apple", sub:"Face ID", id:"apple"},
                  {k:"LinkedIn", sub:"For career", id:"linkedin"},
                ].filter(p=>authProviders.includes(p.id)).map(p=>(
                  <button key={p.k} onClick={()=>handleOAuth(p.id as any)} className="flex-1 glass rounded-xl py-2.5 text-center hover:bg-white hover:text-black transition group">
                    <div className="text-xs font-black">{p.k}</div><div className="text-[11px] opacity-60 group-hover:opacity-60">{p.sub}</div>
                  </button>
                ))}
              </div>
              )}

              <div className="my-4 flex items-center gap-3"><div className="h-px flex-1 bg-white/10"/><span className="text-xs text-white/40">or continue with email</span><div className="h-px flex-1 bg-white/10"/></div>

              <div className="flex gap-2 p-1 rounded-full glass w-fit">
                <button onClick={()=>setAuthMode("signup")} className={`px-4 py-1.5 rounded-full text-sm font-bold ${authMode==="signup"?"bg-white text-black":"text-white/60"}`}>Sign up</button>
                <button onClick={()=>setAuthMode("signin")} className={`px-4 py-1.5 rounded-full text-sm font-bold ${authMode==="signin"?"bg-white text-black":"text-white/60"}`}>Sign in</button>
                <button onClick={()=>{setAuthMode("otp"); setOtpSent(false);}} className={`px-4 py-1.5 rounded-full text-sm font-bold ${authMode==="otp"?"bg-white text-black":"text-white/60"}`}>OTP</button>
              </div>

              <div className="mt-4 space-y-3">
                {authMode==="signup" && (
                  <input value={name} onChange={e=>setName(e.target.value)} placeholder="Full name" className="w-full glass rounded-xl px-4 py-3 text-sm bg-white/[0.06] border-white/10 placeholder:text-white/40 outline-none focus:border-white/20"/>
                )}
                <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com" autoComplete="email" className="w-full glass rounded-xl px-4 py-3 text-sm bg-white/[0.06] border-white/10 placeholder:text-white/40 outline-none focus:border-white/20"/>
                {authMode!=="otp" && (<div className="relative">
                  <input value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password • min 8 chars" type={showPw? "text":"password"} autoComplete={authMode==="signup"?"new-password":"current-password"} className="w-full glass rounded-xl px-4 py-3 pr-16 text-sm bg-white/[0.06] border-white/10 placeholder:text-white/40 outline-none focus:border-white/20"/>
                  <button onClick={()=>setShowPw(v=>!v)} type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-white/60 hover:text-white px-2 py-1 rounded-full glass">{showPw? "Hide":"Show"}</button>
                </div>)}
                {need2FA && (
                  <input value={twoFactorCode} onChange={e=>setTwoFactorCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="2FA code • 6 digits (if enabled)" inputMode="numeric" className="w-full glass rounded-xl px-4 py-3 text-sm bg-amber-500/10 border-amber-400/30 placeholder:text-white/40 outline-none focus:border-amber-400/50"/>
                )}
                {authMode!=="otp" && (
                <div className="flex items-center justify-end text-xs">
                  <Link href="/forgot-password" className="text-white hover:underline">Forgot password?</Link>
                </div>
                )}
                {authMode==="otp" && (
                <div className="space-y-3">
                  {!otpSent ? (
                    <p className="text-xs text-white/60 leading-relaxed">We email a 6-digit code to the address above. No password needed — new here? A fresh account is created automatically.</p>
                  ) : (
                    <div>
                      <input value={otpCode} onChange={e=>setOtpCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="6-digit code" inputMode="numeric" className="w-full glass rounded-xl px-4 py-3 text-sm tracking-[0.5em] text-center bg-white/[0.06] border-white/10 placeholder:text-white/40 outline-none focus:border-white/20"/>
                      <div className="mt-1.5 text-[11px] text-white/40 text-center">Didn't get it? Check your spam folder too.</div>
                    </div>
                  )}
                  <button disabled={authLoading} onClick={()=> otpSent ? handleOtpVerify() : handleOtpRequest()} className="w-full py-3 rounded-xl bg-white text-black font-black disabled:opacity-60">
                    {authLoading ? "Please wait..." : otpSent ? "Verify code" : "Send code"}
                  </button>
                  {otpSent && (
                    <button disabled={authLoading} onClick={handleOtpRequest} className="w-full py-2 text-xs text-white/60 hover:text-white">Resend code</button>
                  )}
                </div>
                )}
                <button disabled={authLoading} onClick={()=> authMode==="signup" ? handleRegister() : handleCredentialsLogin()} style={authMode==="otp"?{display:"none"}:undefined} className="w-full py-3 rounded-xl bg-white text-black font-black disabled:opacity-60">
                  {authLoading ? "Please wait..." : need2FA ? "Verify 2FA & Sign in →" : authMode==="signup" ? "Create account →" : "Sign in →"}
                </button>
                  <button disabled={authLoading} onClick={handleMagicLink} style={(authProviders.includes("email")&&authMode!=="otp")?undefined:{display:"none"}} className="w-full py-3 rounded-xl glass font-bold text-sm">✉ Send magic link (passwordless)</button>
                  {authProviders.includes("email") && authMode!=="otp" && (
                    <div className="text-[11px] text-white/40 text-center">Tip: emails sometimes land in spam — check there too.</div>
                  )}
                <div className="text-xs text-white/40 leading-relaxed text-center">
                  By continuing you agree to Terms & Privacy. We allow paste + password managers • <span className="text-white/70">WCAG AA Auth</span>. OAuth = no cognitive test needed.
                </div>
                <div className="glass rounded-xl p-3 flex items-center gap-2">
                  <span className="text-xs px-2 py-1 rounded-full bg-white text-black font-bold">UPI</span>
                  <span className="text-xs text-white/60">UPI • Cards • Netbanking accepted at checkout</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAYWALL MODAL */}
      {showPaywall && (()=>{
        const billingPeriod = selectedTier === "lifetime" ? "lifetime" : selectedBilling;
        const inrPrice = selectedTier === "lifetime"
          ? PLAN_PRICING.lifetime.lifetime.INR
          : PLAN_PRICING[selectedTier][selectedBilling].INR;
        const usdPrice = selectedTier === "lifetime"
          ? PLAN_PRICING.lifetime.lifetime.USD
          : PLAN_PRICING[selectedTier][selectedBilling].USD;
        const coinUse = Math.min(refCoins, maxCoinsForSubscription(inrPrice));
        const cards = [
          {id:"plus" as const, name:"Plus", tagline:"For consistent learners", accent:"border-cyan-400/30"},
          {id:"pro" as const, name:"Pro", tagline:"For serious communication growth", accent:"border-amber-400/40", popular:true},
          {id:"pro_max" as const, name:"Pro Max", tagline:"For high-volume & professional practice", accent:"border-violet-400/40"},
          {id:"lifetime" as const, name:"Pro Lifetime", tagline:"Permanent Pro-level access", accent:"border-emerald-400/40"},
        ];

        return (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={()=>setShowPaywall(false)}/>
          <div className="relative w-full max-w-[1080px] glass-strong rounded-[28px] overflow-hidden border-white/15 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-violet-600/10 to-indigo-600/10 pointer-events-none"/>
            <div className="relative p-5 md:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-black tracking-widest text-amber-300"><span>◆</span> LINGAUX PLANS</div>
                  <h3 className="mt-2 font-serif text-2xl md:text-3xl font-bold leading-none">Choose the amount of <span className="text-gradient-gold">practice you need.</span></h3>
                  <p className="text-sm text-white/60 mt-2">Recording practice stays unlimited. Paid tiers mainly increase AI analysis, peer access, Academy depth, and advanced coaching.</p>
                </div>
                <button onClick={()=>setShowPaywall(false)} className="w-9 h-9 rounded-full glass grid place-items-center shrink-0">✕</button>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-white/50">Triggered from: <span className="text-white font-semibold">{paywallSource}</span></div>
                <div className="inline-flex p-1 rounded-full glass">
                  <button onClick={()=>setSelectedBilling("monthly")} className={`px-4 py-2 rounded-full text-xs font-black ${selectedBilling==="monthly"?"bg-white text-black":"text-white/60"}`}>Monthly</button>
                  <button onClick={()=>setSelectedBilling("annual")} className={`px-4 py-2 rounded-full text-xs font-black ${selectedBilling==="annual"?"bg-emerald-500 text-white":"text-white/60"}`}>Annual • save ~33%</button>
                </div>
              </div>

              <div className="mt-4 grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {cards.map(p=>{
                  const price = p.id==="lifetime"
                    ? PLAN_PRICING.lifetime.lifetime.INR
                    : PLAN_PRICING[p.id][selectedBilling].INR;
                  const suffix = p.id==="lifetime" ? " once" : selectedBilling==="annual" ? "/year" : "/month";
                  return (
                    <button key={p.id} onClick={()=>setSelectedTier(p.id)} className={`text-left rounded-2xl p-4 border transition ${selectedTier===p.id?"bg-white text-black border-white":`glass ${p.accent}`}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-black">{p.name}</div>
                        {p.popular && <span className={`text-[10px] px-2 py-1 rounded-full font-black ${selectedTier===p.id?"bg-amber-400 text-black":"bg-amber-400 text-black"}`}>MOST POPULAR</span>}
                      </div>
                      <div className="mt-2 text-2xl font-black">₹{price.toLocaleString("en-IN")}<span className={`text-xs font-semibold ${selectedTier===p.id?"text-black/50":"text-white/50"}`}>{suffix}</span></div>
                      <div className={`mt-1 text-xs ${selectedTier===p.id?"text-black/60":"text-white/60"}`}>{p.tagline}</div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 overflow-x-auto rounded-2xl border border-white/10">
                <table className="w-full min-w-[860px] text-xs">
                  <thead className="bg-white/[0.05]">
                    <tr>
                      <th className="text-left p-3">Feature</th>
                      <th className="p-3">Free</th>
                      <th className="p-3">Plus</th>
                      <th className="p-3 bg-amber-400/10">Pro</th>
                      <th className="p-3">Pro Max</th>
                      <th className="p-3">Lifetime</th>
                    </tr>
                  </thead>
                  <tbody className="[&_tr]:border-t [&_tr]:border-white/5 [&_td]:p-3 [&_td]:text-center">
                    <tr><td className="text-left font-bold">Recording + local scan</td><td>Unlimited</td><td>Unlimited</td><td>Unlimited</td><td>Unlimited</td><td>Unlimited</td></tr>
                    <tr><td className="text-left font-bold">Full Triple Scans</td><td>{PLAN_ENTITLEMENTS.free.tripleScansPerMonth}/mo</td><td>{PLAN_ENTITLEMENTS.plus.tripleScansPerMonth}/mo</td><td>{PLAN_ENTITLEMENTS.pro.tripleScansPerMonth}/mo</td><td>{PLAN_ENTITLEMENTS.pro_max.tripleScansPerMonth}/mo</td><td>{PLAN_ENTITLEMENTS.lifetime.tripleScansPerMonth}/mo</td></tr>
                    <tr><td className="text-left font-bold">AI coaching depth</td><td>{PLAN_ENTITLEMENTS.free.aiCoachDepth}</td><td>{PLAN_ENTITLEMENTS.plus.aiCoachDepth}</td><td>{PLAN_ENTITLEMENTS.pro.aiCoachDepth}</td><td>{PLAN_ENTITLEMENTS.pro_max.aiCoachDepth}</td><td>{PLAN_ENTITLEMENTS.lifetime.aiCoachDepth}</td></tr>
                    <tr><td className="text-left font-bold">Peer speaking</td><td>3 min/day</td><td>15 min/day</td><td>Unlimited</td><td>Unlimited</td><td>Unlimited</td></tr>
                    <tr><td className="text-left font-bold">Peer/private chat</td><td>—</td><td>—</td><td>✓</td><td>✓</td><td>✓</td></tr>
                    <tr><td className="text-left font-bold">Academy</td><td>Starter</td><td>Standard</td><td>Full</td><td>Full</td><td>Full</td></tr>
                    <tr><td className="text-left font-bold">Communication games</td><td>Basic</td><td>Full</td><td>Full</td><td>Full</td><td>Full</td></tr>
                    <tr><td className="text-left font-bold">Progress history</td><td>7 days</td><td>90 days</td><td>Unlimited</td><td>Unlimited</td><td>Unlimited</td></tr>

                  </tbody>
                </table>
              </div>

              <div className="mt-6 glass-card rounded-2xl p-5 border-emerald-400/20">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-black tracking-widest text-emerald-300">SELECTED</div>
                    <div className="mt-1 text-lg font-black">{selectedTier==="pro_max"?"Pro Max":selectedTier==="lifetime"?"Pro Lifetime":selectedTier[0].toUpperCase()+selectedTier.slice(1)} • {billingPeriod}</div>
                    <div className="text-sm text-white/60">India price: ₹{inrPrice.toLocaleString("en-IN")}{usdPrice!==null ? ` • International reference: $${usdPrice.toFixed(2)}` : " • International Lifetime amount is configured per payment gateway"}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-black">₹{inrPrice.toLocaleString("en-IN")}</div>
                    <div className="text-xs text-white/50">{billingPeriod==="lifetime"?"one-time":"before optional coin credit"}</div>
                  </div>
                </div>

                {refCoins>0 && (
                  <div className={`mt-4 rounded-xl p-3 border ${useCoinsToggle?"border-emerald-400/40 bg-emerald-500/5":"border-white/10 bg-white/[0.03]"}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold">Apply up to {coinUse} referral coins</div>
                        <div className="text-xs text-white/60">Wallet: {refCoins} coins • subscription cap: 50% • applies to PayU India checkout • coins are consumed only after verified payment.</div>
                      </div>
                      <button onClick={()=>setUseCoinsToggle(v=>!v)} className={`px-4 py-2 rounded-full text-xs font-black ${useCoinsToggle?"bg-emerald-500 text-white":"bg-white text-black"}`}>{useCoinsToggle?"Applied ✓":"Apply coins"}</button>
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  <label className="text-xs font-bold text-white/60">Phone number • required for India card/UPI checkout</label>
                  <input value={payPhone} onChange={e=>setPayPhone(e.target.value.replace(/\D/g,"").slice(0,10))} inputMode="numeric" placeholder="10-digit mobile" className="mt-1.5 w-full glass rounded-xl px-4 py-3 text-sm bg-white/[0.06] border-white/10 outline-none focus:border-white/20"/>
                </div>

                <div className="mt-4 grid sm:grid-cols-2 gap-3">
                  {[
                    {t:"PayU (India)", d:`₹${inrPrice.toLocaleString("en-IN")} • UPI • Cards • NetBanking • supports coin credit`, icon:"₹", id:"payu"},
                    {t:"PayPal (Global)", d:usdPrice!==null ? `$${usdPrice.toFixed(2)} • international cards` : "International Lifetime amount uses the provider-configured equivalent of ₹5,999", icon:"🅿️", id:"paypal"},
                  ].map(m=>(
                    <button key={m.id} onClick={()=>handleSubscribe(m.id as any)} className="text-left glass rounded-2xl p-4 flex gap-3 hover:bg-white hover:text-black transition group">
                      <span className="w-10 h-10 rounded-xl bg-white text-black grid place-items-center shrink-0 group-hover:bg-black group-hover:text-white transition">{m.icon}</span>
                      <div><div className="font-bold text-sm">{m.t}</div><div className="text-xs opacity-60 leading-tight">{m.d}</div></div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 text-[11px] text-white/40 leading-relaxed text-center">
                Lifetime means permanent Pro-level software access under the stated fair-use limits. Human coaching, separately sold products, premium events, and future unusually expensive third-party/AI services are not automatically included.
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* FIRST-SIGNUP TOUR */}
      {tourStep !== null && (()=>{
        const s = TOUR[tourStep];
        if(!s) { endTour(); return null; }
        return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] w-[92vw] max-w-[500px]">
          <div className="glass-strong rounded-[24px] p-5 border-violet-400/30 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black tracking-widest text-violet-300">TOUR • {tourStep+1}/{TOUR.length}</span>
              <button onClick={endTour} className="text-xs text-white/50 hover:text-white">Skip tour</button>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-white text-black grid place-items-center font-black shrink-0">{s.icon}</span>
              <div className="font-bold text-lg leading-none">{s.title}</div>
            </div>
            <p className="mt-2 text-sm text-white/70 leading-relaxed">{s.text}</p>
            <div className="mt-4 flex gap-2">
              {tourStep > 0 && <button onClick={()=>setTourStep(tourStep-1)} className="px-4 py-2.5 rounded-full glass text-xs font-bold">← Back</button>}
              <button onClick={()=>{ setActive(s.tab); if(tourStep < TOUR.length-1){ setTourStep(tourStep+1); } else { endTour(); } }} className="flex-1 py-2.5 rounded-full bg-white text-black text-xs font-black">
                {tourStep < TOUR.length-1 ? `Show me ${TOUR[tourStep+1].title} →` : "Finish tour ✓"}
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* ACADEMY COURSE MODAL */}
      {openCourse && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={()=>{setOpenCourse(null); setOpenLesson(null);}}/>
          <div className="relative w-full max-w-[640px] glass-strong rounded-[24px] overflow-hidden border-white/15 shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="sticky top-0 glass-strong border-b border-white/10 p-5 flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-black tracking-widest text-amber-300">{(openCourse.title||"COURSE").toUpperCase()}</div>
                <h3 className="mt-1 font-serif text-xl font-bold leading-tight">{openCourse.description || openCourse.title}</h3>
                <div className="mt-1 text-xs text-white/50">{openCourse.items?.length || openCourse.lessons} lessons • {doneIds.filter(d=>(openCourse.items||[]).some((l:any)=>l.id===d)).length} completed</div>
              </div>
              <button onClick={()=>{setOpenCourse(null); setOpenLesson(null);}} className="w-8 h-8 rounded-full glass grid place-items-center shrink-0">✕</button>
            </div>
            {openLesson ? (
              <div className="p-5">
                <button onClick={()=>{ stopSpeak(); setOpenLesson(null); }} className="text-xs text-white/60 hover:text-white">← All lessons</button>
                <div className="mt-2 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-white text-black grid place-items-center font-black shrink-0">{String(openLesson.order).padStart(2,"0")}</span>
                  <div className="font-bold text-sm">{openLesson.title}</div>
                  {doneIds.includes(openLesson.id) && <span className="ml-auto text-xs px-2 py-1 rounded-full bg-emerald-500 text-white font-bold">✓ Done</span>}
                </div>
                <div className="mt-3 flex gap-2">
                  {!speaking ? (
                    <button onClick={()=>speakLesson(`${openLesson.title}. ${openLesson.body}`)} className="px-4 py-2 rounded-full glass text-xs font-bold">▶ Listen to this lesson</button>
                  ) : (
                    <button onClick={stopSpeak} className="px-4 py-2 rounded-full bg-red-500 text-white text-xs font-bold animate-pulse">■ Stop audio</button>
                  )}
                  <span className="text-xs text-white/40 self-center">{openLesson.minutes} min read • narrated audio included</span>
                </div>
                {openLesson.videoUrl ? (
                  <div className="mt-4 rounded-2xl overflow-hidden border border-white/10 aspect-video bg-black">
                    <iframe src={openLesson.videoUrl.replace("watch?v=","embed/")} className="w-full h-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture" allowFullScreen title={openLesson.title}/>
                  </div>
                ) : null}
                <div className="mt-4 space-y-3 text-sm text-white/80 leading-relaxed whitespace-pre-line">{openLesson.body}</div>
                {openLesson.drill ? (
                  <div className="mt-5 glass rounded-xl p-4 border-amber-400/20">
                    <div className="text-xs font-black tracking-widest text-amber-300">YOUR DRILL</div>
                    <div className="mt-1 text-sm text-white/80 leading-relaxed">{openLesson.drill}</div>
                  </div>
                ) : null}
                <AcademySprintCard
                  slug={openCourse.slug}
                  order={openLesson.order}
                  total={(openCourse.items||[]).length || openCourse.lessons || 1}
                  onRecord={(prompt)=>{ stopSpeak(); setTopic(prompt); setOpenCourse(null); setOpenLesson(null); setActive("studio"); }}
                />
                <div className="mt-5 flex gap-2">
                  {!doneIds.includes(openLesson.id) ? (
                    <button onClick={async()=>{
                      try{
                        const res = await fetch("/api/courses/complete",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({lessonId:openLesson.id})});
                        const j = await res.json();
                        if(!res.ok){ if(j.code==="PAYWALL"){ triggerPaywall("academy-lesson"); return; } throw new Error(j.error); }
                        setDoneIds(d=>[...d, openLesson.id]);
                        setToast("Lesson complete ✓"); setTimeout(()=>setToast(null),2000);
                      }catch(e:any){ setToast(e.message||"Failed"); setTimeout(()=>setToast(null),3000); }
                    }} className="flex-1 py-3 rounded-xl bg-white text-black font-black text-sm">Mark lesson done</button>
                  ) : (
                    <div className="flex-1 py-3 rounded-xl glass font-bold text-sm text-center">Completed ✓</div>
                  )}
                  <button onClick={()=>{ const next=(openCourse.items||[]).find((l:any)=>l.order===openLesson.order+1); if(next){ if(!next.locked){ stopSpeak(); loadLesson(next); } else { triggerPaywall("academy-lesson"); } } else { setToast("Course complete — pick another"); setTimeout(()=>setToast(null),2500); } }} className="px-5 py-3 rounded-xl glass font-bold text-sm">Next →</button>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-2">
                {(openCourse.items||[]).map((l:any)=>(
                  <button key={l.id} onClick={()=>{ if(!l.locked){ loadLesson(l); } else { triggerPaywall("academy-lesson"); } }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition ${!l.locked ? "glass hover:bg-white/[0.08]" : "glass border-amber-400/20 opacity-80"}`}>
                    <span className="w-8 h-8 rounded-xl bg-white text-black grid place-items-center font-black shrink-0 text-xs">{String(l.order).padStart(2,"0")}</span>
                    <span className="flex-1 min-w-0"><span className="text-sm font-bold block truncate">{l.title}</span><span className="text-xs text-white/50">{l.minutes} min • lesson + drill + audio</span></span>
                    {doneIds.includes(l.id) ? <span className="w-6 h-6 rounded-full bg-emerald-500 text-white grid place-items-center text-xs shrink-0">✓</span> : (l.locked ? <span className="text-xs px-2 py-1 rounded-full bg-amber-400 text-black font-black shrink-0">LOCKED</span> : null)}
                  </button>
                ))}
                {lessonLoading && (
                  <div className="glass rounded-xl p-4 text-sm text-white/60 text-center">Loading lesson…</div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] glass-strong rounded-full px-5 py-3 flex items-center gap-3 border-white/15 shadow-xl max-w-[92vw]">
          <span className="w-8 h-8 rounded-full bg-white text-black grid place-items-center font-black">✓</span>
          <span className="text-sm font-semibold whitespace-nowrap">{toast}</span>
          <button onClick={()=>setToast(null)} className="ml-2 w-7 h-7 rounded-full glass grid place-items-center text-xs">✕</button>
        </div>
      )}

      {/* FOOTER mini */}
      <footer className="border-t border-white/5 glass mt-8">
        <div className="max-w-[1600px] mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-white/40">
          <span>© 2026 LINGAUX Labs • Made for global speakers • <Link href="/privacy" className="text-white/70 hover:text-white">Privacy</Link> • <Link href="/terms" className="text-white/70 hover:text-white">Terms</Link> • <Link href="/refund" className="text-white/70 hover:text-white">No-Refund Policy</Link> • <Link href="/cookies" className="text-white/70 hover:text-white">Cookies</Link> · <a href="mailto:xasancobalt@gmail.com" aria-label="Connect to Administrator by email" className="text-white/70 hover:text-white">Connect to Administrator: xasancobalt@gmail.com</a></span>
          <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"/> LINGAUX is live</span>
        </div>
      </footer>
    </div>
  );
}
