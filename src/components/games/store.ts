// LINGAUX Games — client-side controller store (single-user, localStorage-backed).
// Faithful port of the standalone WordPlay state/scoring engine, plus DB XP sync.
"use client";
import { useSyncExternalStore } from "react";
import type { Scene } from "@/lib/gamesEngine";
import { masSet } from "@/lib/gamesEngine";
import type { GameId, GameState, MetaStats, Quest, UserSettings, Word } from "@/lib/gameData";
import {
  ACH, GAME_IDS, LSK, RAW_WORDS, XP_CORRECT, defaultState, defaultMeta,
  getPool, getReviewPool, levelIndex, loadMeta, loadState, questProg, saveMeta, saveState, todayKey,
} from "@/lib/gameData";

let state: GameState = defaultState();
let meta: MetaStats = defaultMeta();
let version = 0;
let initialized = false;
const listeners = new Set<() => void>();

const toasts: { id: number; msg: string; ach: boolean }[] = [];
let caption = "";
let toastId = 0;
let homeScene: Scene | null = null;
let miniScene: Scene | null = null;

function init() {
  if (initialized) return;
  initialized = true;
  try { state = loadState(); meta = loadMeta(); checkDaily(); persist(); } catch { /* keep defaults */ }
}

function notify() {
  version++;
  listeners.forEach((l) => l());
}
export const subscribe = (fn: () => void) => { init(); listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getVersion = () => { init(); return version; };
export const useGameVersion = () => useSyncExternalStore(subscribe, getVersion, () => 0);
export const getState = () => state;
export const getMeta = () => meta;

/* ==================== LOCAL STORAGE ==================== */
function persist() {
  try {
    saveState(state);
    saveMeta(meta);
  } catch { /* ignore */ }
}

function checkDaily() {
  const tk = todayKey();
  if (meta.daily.date !== tk) {
    meta.daily = { date: tk, played: 0, correct: 0, streak: 0, games: {}, known: 0, reviewed: 0, xp: 0, claimed: [] };
  }
}

export function calcStreak(): number {
  const h = meta.history;
  if (!Object.keys(h).length) return 0;
  const cur = new Date();
  if (!h[todayKey()]) cur.setDate(cur.getDate() - 1);
  let s = 0;
  while (h[cur.getFullYear() + "-" + String(cur.getMonth() + 1).padStart(2, "0") + "-" + String(cur.getDate()).padStart(2, "0")]) {
    s++;
    cur.setDate(cur.getDate() - 1);
  }
  return s;
}

/* ==================== SCORING / XP ==================== */
export const STREAK_DOUBLE_DAYS = 7;
const xpFor = (base: number) => (calcStreak() >= STREAK_DOUBLE_DAYS ? base * 2 : base);

export function gainXP(n: number) {
  if (!n) return;
  checkDaily();
  const prev = levelIndex(state.totalXP);
  state.totalXP += n;
  meta.history[todayKey()] = (meta.history[todayKey()] || 0) + n;
  meta.lastDay = todayKey();
  meta.daily.xp += n;
  persist();
  notify();
  const now = levelIndex(state.totalXP);
  if (now > prev) {
    toast(`🎓 Level up! You are now ${LEVELS[now].icon} ${LEVELS[now].name}`, true);
    sfxWin();
    masSet("celebrate", 2600);
    if (homeScene) homeScene.burst(40);
    fireConfetti();
  }
  checkAch();
}
export const LEVELS = [
  { xp: 0, name: "Novice Learner", icon: "🌱" }, { xp: 100, name: "Word Explorer", icon: "🧭" },
  { xp: 250, name: "Vocabulary Builder", icon: "🛠️" }, { xp: 500, name: "Language Hiker", icon: "🥾" },
  { xp: 1000, name: "Word Weaver", icon: "🧶" }, { xp: 1800, name: "Fluency Apprentice", icon: "🔧" },
  { xp: 3000, name: "Blue Ribbon", icon: "🎖️" }, { xp: 5000, name: "Word Sage", icon: "🦉" },
  { xp: 8000, name: "Grammar Master", icon: "👨‍🏫" }, { xp: 12000, name: "English Alchemist", icon: "⚗️" },
];

export function addScore(n: number) {
  const bonus = state.timed && n >= XP_CORRECT ? 5 : 0;
  const got = xpFor(n + (state.streak >= 5 ? 5 : 0) + bonus);
  state.score += got;
  state.correct++;
  gainXP(got);
  notify();
}

export function onAnswer(ok: boolean) {
  checkDaily();
  state.streak = ok ? state.streak + 1 : 0;
  if (state.streak > state.bigStreak) state.bigStreak = state.streak;
  if (ok) meta.correct++; else meta.wrong++;
  if (ok) meta.daily.correct++;
  if (state.streak > meta.daily.streak) meta.daily.streak = state.streak;
  if (state.streak > meta.bestStreak) meta.bestStreak = state.streak;
  persist();
  checkAch();
  notify();
}

export function addReviewCorrect() {
  meta.reviewCorrect++;
  checkDaily();
  meta.daily.reviewed++;
  persist();
  notify();
}

export function markWrong(w: string) {
  state.mistakes[w] = (state.mistakes[w] || 0) + 1;
  const i = state.known.indexOf(w);
  if (i > -1) state.known.splice(i, 1);
  persist();
  notify();
}
export function markRight(w: string) {
  if (state.mistakes[w]) {
    state.mistakes[w]--;
    if (state.mistakes[w] <= 0) delete state.mistakes[w];
  }
  persist();
  notify();
}
export function markKnown(w: string) {
  if (!state.known.includes(w)) state.known.push(w);
  if (state.mistakes[w]) delete state.mistakes[w];
  persist();
  notify();
}
export function bumpDailyKnown() {
  checkDaily();
  meta.daily.known++;
  persist();
  notify();
}

/* ==================== ACHIEVEMENTS ==================== */
export function checkAch() {
  const had = Object.keys(state.achievements).length;
  for (const a of ACH) {
    if (state.achievements[a.id] || achPredicate(a.id)) continue;
    state.achievements[a.id] = new Date().toISOString();
    toast(`🏆 Achievement unlocked: ${a.name}`, true);
    sfxWin();
  }
  if (Object.keys(state.achievements).length !== had) {
    persist();
    notify();
  }
}

export function achPredicate(id: string): boolean {
  const best = Object.keys(state.best).reduce((m, k) => Math.max(m, state.best[k]), 0);
  switch (id) {
    case "first_steps": return meta.played >= 1;
    case "hot10": return meta.bestStreak >= 10;
    case "centurion": return best >= 100;
    case "collector": return state.totalXP >= 500;
    case "scholar": return state.totalXP >= 2000;
    case "word_master": return state.known.length >= 25;
    case "vocab_guru": return state.known.length >= 50;
    case "owl": return meta.reviewCorrect >= 10;
    case "grind": return calcStreak() >= 3;
    case "explorer": return Object.keys(state.best).length >= GAME_IDS.length;
    case "legend": return meta.perfectRounds >= 1;
    case "rising_star": return levelIndex(state.totalXP) >= 4;
    default: return false;
  }
}

export function achFor(): typeof ACH {
  return ACH;
}
export function achProg(a: { id: string }): string {
  const best = Object.keys(state.best).reduce((m, k) => Math.max(m, state.best[k]), 0);
  switch (a.id) {
    case "hot10": return `${Math.min(meta.bestStreak, 10)}/10`;
    case "centurion": return `${best}/100`;
    case "collector": return `${Math.min(state.totalXP, 500)}/500`;
    case "scholar": return `${Math.min(state.totalXP, 2000)}/2000`;
    case "word_master": return `${Math.min(state.known.length, 25)}/25`;
    case "vocab_guru": return `${Math.min(state.known.length, 50)}/50`;
    case "owl": return `${Math.min(meta.reviewCorrect, 10)}/10`;
    case "grind": return `${Math.min(calcStreak(), 3)}/3`;
    case "explorer": return `${Object.keys(state.best).length}/${GAME_IDS.length} games`;
    default: return state.achievements[a.id] ? "✓ earned" : "0%";
  }
}

/* ==================== QUESTS ==================== */
export const QUEST_TMPL: Omit<Quest, "idx">[] = [
  { metric: "correct", target: 15, name: "Sharpshooter", icon: "🎯", xp: 30 },
  { metric: "played", target: 3, name: "Round Tripper", icon: "🎮", xp: 20 },
  { metric: "gamesN", target: 3, name: "Variety Hour", icon: "🌈", xp: 25 },
  { metric: "reviewed", target: 5, name: "Mistake Crusher", icon: "🔁", xp: 25 },
  { metric: "known", target: 8, name: "Word Hoarder", icon: "⭐", xp: 25 },
  { metric: "xp", target: 150, name: "XP Machine", icon: "💸", xp: 35 },
  { metric: "streak", target: 6, name: "Hot Streaker", icon: "🔥", xp: 30 },
];
export const QUEST_LABELS: Record<string, string> = {
  correct: "correct answers", played: "games played", gamesN: "different games",
  reviewed: "words reviewed", known: "words mastered", xp: "XP earned today", streak: "answer streak",
};

const daySeed = new Date().setHours(0, 0, 0, 0) / 864e5;
export function todaysQuests(): Quest[] {
  return [0, 1, 2].map((i) => {
    const q = QUEST_TMPL[(daySeed + i) % QUEST_TMPL.length];
    return { idx: (daySeed + i) % QUEST_TMPL.length, ...q };
  });
}
export function questProgFor(q: Quest): number {
  checkDaily();
  return questProg(q, meta.daily);
}
export function claimQuest(idx: number) {
  checkDaily();
  if (meta.daily.claimed.includes(idx)) return;
  const q = QUEST_TMPL[idx];
  if (!q || !todaysQuests().some(d => d.idx === idx) || questProgFor({ ...q, idx }) < q.target) return;
  meta.daily.claimed.push(idx);
  persist();
  gainXP(q.xp);
  toast(`🎉 Quest complete! +${q.xp} XP`, true);
  notify();
}

/* ==================== ROUND LIFECYCLE ==================== */
export interface RoundResult {
  game: GameId;
  score: number;
  correct: number;
  total: number;
  perfect: boolean;
}

let lastResult: RoundResult | null = null;
export function getLastResult() { return lastResult; }
export function clearLastResult() { lastResult = null; }

let roundN = 0;
let currentRoundId = "";
let poolCache: { key: string; pool: Word[] } | null = null;
export function getGoodPool(game: GameId, db: Word[] = getAllDb()): Word[] {
  const key = game + "__" + roundN;
  if (poolCache && poolCache.key === key) return poolCache.pool;
  let pool: Word[];
  if (game === "review") {
    const p = getReviewPool(state.mistakes, db);
    pool = p || [];
  } else {
    pool = getPool(db, state.diff, state.cat === "All words" ? "all" : (state.cat || "all"));
  }
  poolCache = { key, pool };
  return pool;
}

function getAllDb(): Word[] {
  const all: Word[] = [...RAW_WORDS];
  try {
    const custom = JSON.parse(window.localStorage.getItem("lingaux_games_custom") || "[]") as { w: string; d: string; h?: string }[];
    custom.forEach((r) => all.push({ word: r.w.toLowerCase(), def: r.d, hint: r.h || `Your word: ${r.w}`, cat: "Custom", level: state.diff }));
  } catch { /* ignore */ }
  return all;
}

export function startGame(id: GameId) {
  currentRoundId = crypto.randomUUID();
  state.game = id;
  state.score = 0;
  state.streak = 0;
  state.bigStreak = 0;
  state.total = 0;
  state.correct = 0;
  lastResult = null;
  roundN++;
  poolCache = null;
  clearTimer();
  cancelSpeech();
  masSet("happy", 950);
  notify();
}

export function endRound(): RoundResult {
  clearTimer();
  cancelSpeech();
  const id = state.game!;
  const acc = state.total ? Math.round((state.correct / state.total) * 100) : 0;
  checkDaily();
  meta.played++;
  meta.daily.played++;
  meta.playedByGame[id] = (meta.playedByGame[id] || 0) + 1;
  meta.daily.games[id] = (meta.daily.games[id] || 0) + 1;
  if (acc === 100) meta.perfectRounds++;
  const wasBest = !state.best[id] || state.score > state.best[id];
  if (wasBest) state.best[id] = state.score;
  persist();
  checkAch();
  if (state.score >= 80) { masSet("celebrate", 2600); if (homeScene) homeScene.burst(40); fireConfetti(); sfxWin(); }
  else masSet("happy", 950);
  notify();
  const result: RoundResult = { game: id, score: state.score, correct: state.correct, total: state.total, perfect: acc === 100 };
  lastResult = result;
  reportToDb(result);
  return result;
}

export function exitToHome() {
  clearTimer();
  cancelSpeech();
  state.game = null;
  lastResult = null;
  masSet("happy", 950);
  notify();
}

/* ==================== SETTINGS / FILTERS ==================== */
export function setDiff(diff: string) { state.diff = diff; persist(); notify(); }
export function setCat(cat: string) { state.cat = cat; persist(); notify(); }
export function toggleTimed() { state.timed = !state.timed; persist(); notify(); }
export function setSettings(s: Partial<UserSettings>) {
  state.settings = { ...state.settings, ...s };
  persist();
  notify();
}
export function resetAll() {
  state = defaultState();
  meta = defaultMeta();
  try {
    Object.values(LSK).forEach((k) => window.localStorage.removeItem(k));
    window.localStorage.removeItem("lingaux_games_custom");
  } catch { /* ignore */ }
  notify();
}

/* ==================== CUSTOM WORDS ==================== */
export function customWords(): Word[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem("lingaux_games_custom") || "[]") as { w: string; d: string; h?: string }[];
    return raw.map((r) => ({ word: r.w.toLowerCase(), def: r.d, hint: r.h || `Your word: ${r.w}`, cat: "abstract", level: "medium" }));
  } catch { return []; }
}
export function saveCustomList(words: string[]) {
  try {
    window.localStorage.setItem("lingaux_games_custom", JSON.stringify(words.map(w => ({ w, d: "", h: "" }))));
  } catch { /* ignore */ }
  notify();
}
export function setTimedNow(t: boolean) { state.timed = t; persist(); notify(); }

/* ==================== DB XP SYNC (LINGAUX ledger) ==================== */
export function reportToDb(r: RoundResult) {
  try {
    fetch("/api/games/result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ game: r.game, score: r.score, correct: r.correct, total: r.total, perfect: r.perfect, roundId: currentRoundId }),
    }).catch(() => { /* offline — local persistence covers it */ });
  } catch { /* ignore */ }
}

/* ==================== TOAST / CONFETTI ==================== */
export function toast(msg: string, ach = false) {
  toasts.push({ id: ++toastId, msg, ach });
  if (toasts.length > 3) toasts.shift();
  notify();
}
export function dismissToast(id: number) {
  const i = toasts.findIndex((t) => t.id === id);
  if (i > -1) { toasts.splice(i, 1); notify(); }
}
export function getToasts() { return [...toasts]; }
export function setCaption(t: string) { caption = t; notify(); }
export function getCaption() { return caption; }

export function fireConfetti() {
  try { window.dispatchEvent(new CustomEvent("wp-confetti")); } catch { /* ignore */ }
}
export function bigBurst() {
  if (homeScene) homeScene.burst(40);
  fireConfetti();
}

/* ==================== MASCOT SCENE REGISTRY ==================== */
export function registerScene(role: "home" | "mini", sc: Scene | null) {
  if (role === "home") homeScene = sc;
  else miniScene = sc;
}
export function getScene(role: "home" | "mini") {
  return role === "home" ? homeScene : miniScene;
}
export function masHappy() { masSet("happy", 950); }
export function masSad() { masSet("sad", 1200); }
export function masThink() { masSet("think", 1500); }
export function masCelebrate() { masSet("celebrate", 2600); }
export function react(ok: boolean, msg: string) {
  setCaption(ok ? `✅ ${msg}` : `❌ ${msg}`);
  masSet(ok ? "happy" : "sad", ok ? 950 : 1200);
}
export function masBurstScenes() {
  if (homeScene) homeScene.burst(16);
  if (miniScene) miniScene.burst(16);
}

/* ==================== AUDIO ==================== */
export function speakWord(text: string, rate?: number) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const acc: Record<string, string> = { us: "en-US", gb: "en-GB", au: "en-AU" };
  u.lang = acc[state.settings.accent] || "en-US";
  u.rate = rate || state.settings.speed;
  if (state.settings.voiceURI) {
    const v = (window.speechSynthesis.getVoices() || []).find((v) => v.voiceURI === state.settings.voiceURI && v.lang === u.lang);
    if (v) u.voice = v;
  }
  window.speechSynthesis.speak(u);
}
export function cancelSpeech() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
let AC: AudioContext | null = null;
function beep(freq: number, dur: number, type: OscillatorType, gain?: number, delay?: number) {
  if (!state.settings.sound) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    AC = AC || new Ctx();
    const t0 = AC.currentTime + (delay || 0);
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || "sine";
    o.frequency.value = freq;
    o.connect(g); g.connect(AC.destination);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.start(t0); o.stop(t0 + dur);
  } catch { /* ignore */ }
}
export function sfxOk() { beep(523, .09, "sine"); beep(784, .12, "sine", .12, .08); }
export function sfxNo() { beep(220, .12, "sawtooth", .07); beep(160, .2, "sawtooth", .07, .1); }
export function sfxWin() { [523, 659, 784, 1046].forEach((f, i) => beep(f, .14, "sine", .12, i * .11)); }
export function sfxFlip() { beep(700, .05, "sine", .05); }

/* ==================== TIMER (module-level, used by timed games) ==================== */
let timerInt: ReturnType<typeof setInterval> | null = null;
const timerListeners = new Set<() => void>();
export function subscribeTimer(fn: () => void) { timerListeners.add(fn); return () => { timerListeners.delete(fn); }; }
export const useTimerTick = () => useSyncExternalStore(subscribeTimer, getTimerLeft, () => -1);
let timerLeft = -1;
export function getTimerLeft() { return timerLeft; }
export function clearTimer() {
  if (timerInt) { clearInterval(timerInt); timerInt = null; }
  timerLeft = -1;
  timerListeners.forEach((l) => l());
}
export function startTimer(sec: number, cb: () => void) {
  clearTimer();
  timerLeft = sec;
  timerListeners.forEach((l) => l());
  timerInt = setInterval(() => {
    timerLeft -= 0.25;
    timerListeners.forEach((l) => l());
    if (timerLeft <= 0) { clearTimer(); cb(); }
  }, 250);
}