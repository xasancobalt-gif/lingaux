// LINGAUX Games — Home screen: hero, stats, quests, games, categories, calendar.
"use client";
import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  useGameVersion, getState, getMeta, calcStreak, todaysQuests, questProgFor, claimQuest,
  startGame, setCat, getCaption, setDiff,
} from "@/components/games/store";
import { GAME_IDS, GAMES_META, CATS, LEVELS, levelIndex, RAW_WORDS } from "@/lib/gameData";
import MascotScene from "@/components/games/MascotScene";

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`glass-card rounded-[28px] p-6 ${className}`}>{children}</div>;
}

export default function Home({ fullGamesUnlocked, onOpenLibrary, onOpenAch }: { fullGamesUnlocked: boolean; onOpenLibrary: () => void; onOpenAch: () => void }) {
  const [cat, setCatLocal] = useState<string>("All words");
  useGameVersion();

  const s = getState();
  const m = getMeta();
  const quests = todaysQuests();
  const lvlIdx = levelIndex(s.totalXP);
  const lvlObj = LEVELS[lvlIdx] || LEVELS[0];
  const streak = calcStreak();
  const done = (m.daily.claimed || []).length;
  const inCat = cat === "All words" ? RAW_WORDS.length : RAW_WORDS.filter(w => w.cat === cat).length;
  const catName = cat === "All words" ? "All words" : (CATS.find(c => c.id === cat)?.name || cat);

  return (
    <div className="max-w-4xl mx-auto w-full flex flex-col gap-5">
      {/* HERO */}
      <Card className="relative overflow-hidden min-h-[280px]">
        <div className="grid md:grid-cols-2 gap-4 items-stretch">
          <div className="relative flex flex-col justify-between p-2">
            <div>
              <div className="text-xs uppercase tracking-widest text-amber-400/80 font-bold mb-3">Daily quests</div>
              <div className="flex flex-col gap-1.5">
                {quests.filter(q => questProgFor(q) < q.target).slice(0, 3).map(q => (
                  <button key={q.idx}
                    onClick={() => questProgFor(q) >= q.target && claimQuest(q.idx)}
                    className="text-left text-[11px] px-3 py-2 rounded-xl glass hover:bg-white/10">
                    <span className="text-white/70">🎯 {q.name}</span>
                    <span className="ml-2 text-amber-300">{questProgFor(q)}/{q.target} · +{q.xp} XP</span>
                  </button>
                ))}
                {!quests.length && <div className="text-xs text-white/50">No quests today</div>}
              </div>
              <div className="mt-3 text-[11px] text-white/40">{done} quests claimed today</div>
            </div>
            <div className="mt-4">
              <div className="text-[11px] text-white/40">Total XP</div>
              <div className="text-3xl font-black text-gradient-gold">{s.totalXP.toLocaleString()}</div>
              <div className="text-sm text-white/60 mt-0.5">{lvlObj.icon} Level {lvlIdx + 1} · {lvlObj.name} · {xpToNext(s.totalXP, lvlIdx)} XP to next</div>
            </div>
          </div>
          <div className="relative min-h-[220px]">
            <MascotScene role="home" className="w-full h-full min-h-[220px]" />
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-[#06060A] to-transparent pointer-events-none" />
      </Card>

      {/* GAMES */}
      <Card>
        <h3 className="font-bold text-lg mb-4">Play</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {GAME_IDS.map(id => {
            const g = GAMES_META[id];
            const locked = !fullGamesUnlocked && !["scramble","match","quiz"].includes(id);
            return (
              <button key={id}
                onClick={() => {
                  if (locked) {
                    window.location.href = "/?paywall=1&source=games";
                    return;
                  }
                  setCat(cat); setDiff(s.diff); startGame(id);
                }}
                className={`group flex items-center gap-4 p-4 rounded-2xl glass transition text-left ${locked ? "opacity-60 border border-amber-400/20" : "hover:bg-white/10"}`}>
                <span className="text-3xl">{g.icon}</span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center gap-2">
                    <b>{g.name}</b>
                    {locked ? <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400 text-black font-black">PLUS</span> : <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/50">{m.playedByGame?.[id] ?? 0}×</span>}
                  </span>
                  <span className="block text-xs text-white/50 truncate">{g.tip}</span>
                  <span className="block text-xs text-amber-300/80 mt-0.5">Best: {s.best?.[id] ?? 0}</span>
                </span>
                <span className="text-white/30 group-hover:text-amber-300 transition">{locked ? "🔒" : "→"}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[11px] text-white/40">
          Category: <b>{catName}</b> · {inCat} words · Difficulty: <b>{s.diff}</b> · {s.timed ? "Timed mode" : "Relaxed mode"}
        </p>
      </Card>

      {/* SKILL ARCADE — applied English, separate from the vocabulary games */}
      <section className="rounded-[28px] border border-cyan-400/25 bg-gradient-to-br from-cyan-500/15 via-black/10 to-violet-500/15 p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <span className="text-xs uppercase tracking-widest font-black text-cyan-300">New · Real-world English</span>
            <h2 className="mt-2 text-2xl font-black">Skill Arcade: Learn by playing</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/70">Word puzzles build vocabulary. These challenges teach the next step: natural responses, sentence accuracy, listening, and social confidence.</p>
          </div>
          <Link href="/games/arcade" className="rounded-xl px-5 py-3 bg-white text-black font-black text-sm hover:bg-cyan-100 transition">Explore Skill Arcade →</Link>
        </div>
        <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-2">
          {[
            { icon:"💬",label:"Dialogue Quest",skill:"Conversation" },
            { icon:"🧩",label:"Grammar Rescue",skill:"Grammar" },
            { icon:"🎧",label:"Listening Detective",skill:"Listening" },
            { icon:"🎭",label:"Tone Master",skill:"Social fluency" },
          ].map(item=>(
            <Link key={item.label} href="/games/arcade" className="rounded-2xl border border-white/10 bg-black/25 p-3 hover:bg-white/10 transition">
              <div className="text-2xl">{item.icon}</div>
              <div className="mt-2 font-bold text-sm">{item.label}</div>
              <div className="text-xs text-white/50">{item.skill}</div>
            </Link>
          ))}
        </div>
        <p className="mt-3 text-xs text-white/50">Beginner · Intermediate · Advanced • Five challenges per round • Helpful explanations after every answer</p>
      </section>

      {/* QUESTS + CALENDAR */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-lg">Quests</h3>
            <span className="text-[11px] px-2 py-1 rounded-full glass text-amber-200">{done}/{quests.length} claimed</span>
          </div>
          <div className="flex flex-col gap-2">
            {quests.map(q => {
              const claimed = m.daily.claimed?.includes(q.idx) || false;
              const prog = questProgFor(q);
              const pct = Math.min(100, Math.round((prog / q.target) * 100));
              return (
                <div key={q.idx} className="flex items-center gap-3">
                  <span className="text-xl">{q.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-xs">
                      <span className={claimed ? "text-emerald-300" : "text-white/80"}>{q.name}</span>
                      <span className="text-white/40">{prog}/{q.target} · {claimed ? "✓ claimed" : `+${q.xp} XP`}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className={`h-full rounded-full ${claimed ? "bg-emerald-400" : "bg-gradient-to-r from-amber-400 to-amber-500"}`} style={{ width: `${claimed ? 100 : pct}%` }} />
                    </div>
                  </div>
                  {!claimed && <button onClick={() => claimQuest(q.idx)}
                    className={`text-[11px] px-3 py-1.5 rounded-full font-bold ${pct >= 100 ? "bg-amber-400 text-black hover:bg-amber-300" : "bg-white/10 text-white/50"}`}>
                    {pct >= 100 ? "Claim" : "Locked"}
                  </button>}
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <h3 className="font-bold text-lg mb-3">Year calendar · {streak >= 2 ? `${streak} day streak 🔥` : "start a streak"}</h3>
          <CalendarGrid />
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-white/50">
            <span><b className="text-amber-300">{m.daily.xp || 0}</b> XP today</span>
            <span><b className="text-emerald-300">{m.daily.known || 0}</b> words mastered today</span>
            <span><b className="text-white/70">{m.bestStreak}</b> best answer streak</span>
          </div>
        </Card>
      </div>

      {/* CATEGORIES + FOOTER */}
      <Card>
        <h3 className="font-bold text-lg mb-3">Categories</h3>
        <div className="flex flex-wrap gap-2">
          {[{ id: "All words", name: "All words" }, ...CATS.slice(1)].map(c => (
            <button key={c.id} onClick={() => setCatLocal(c.id)}
              className={`px-4 py-2 rounded-full text-sm transition ${cat === c.id ? "bg-amber-400 text-black font-bold" : "glass hover:bg-white/10"}`}>
              {c.name}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-white/40">{inCat} words in this pool.</p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <button onClick={onOpenLibrary} className="px-5 py-2 rounded-full glass hover:bg-white/10">📚 Word library</button>
          <button onClick={onOpenAch} className="px-5 py-2 rounded-full glass hover:bg-white/10">🏆 Achievements</button>
          <button onClick={() => getCaption() && undefined} className="px-5 py-2 rounded-full glass hover:bg-white/10 invisible" aria-hidden="true">spacer</button>
        </div>
      </Card>
    </div>
  );
}

function xpToNext(xp: number, lvlIdx: number) {
  const next = LEVELS[lvlIdx + 1];
  return next ? next.xp - xp : 0;
}

function CalendarGrid() {
  const m = getMeta();
  const hist = (m.history || {}) as Record<string, number>;
  const max = Math.max(10, ...Object.values(hist));
  const now = new Date();
  const y = now.getFullYear();
  const mo = now.getMonth();
  const daysInMonth = new Date(y, mo + 1, 0).getDate();
  const cells = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: "repeat(7, minmax(0,1fr))" }}>
      {cells.map(d => {
        const key = `${y}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const v = hist[key];
        const level = v ? Math.min(4, 1 + Math.round((v / max) * 3)) : 0;
        const isToday = key === todayKeyNow();
        return (
          <div key={d}
            className={`aspect-square rounded-[4px] ${isToday ? "ring-1 ring-amber-300" : ""} ${
              level === 0 ? "bg-white/[0.04]" :
              level === 1 ? "bg-amber-900/60" :
              level === 2 ? "bg-amber-700/70" :
              level === 3 ? "bg-amber-500/70" :
              "bg-amber-400/90"}`}
            title={`${v ? `${v} XP` : "No games"} — ${key}`} />
        );
      })}
    </div>
  );
}

function todayKeyNow() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}