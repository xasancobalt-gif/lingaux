// LINGAUX Games — screens part 1: Scramble, Match, Quiz.
"use client";
import { useEffect, useRef, useState } from "react";
import {
  useGameVersion, react, setCaption, speakWord, startTimer, clearTimer, onAnswer, addScore,
  markWrong, sfxNo, sfxOk, getState, endRound,
} from "@/components/games/store";
import { shuffle, RAW_WORDS } from "@/lib/gameData";
import type { Word } from "@/lib/gameData";

function endNow() { endRound(); }
function DB() { return RAW_WORDS; }

/* ==================== 1. SCRAMBLE ==================== */
export function ScrambleScreen({ pool }: { pool: Word[] }) {
  const [, bump] = useState(0);
  useGameVersion();
  const iRef = useRef(0);
  const [input, setInput] = useState("");
  const [fb, setFb] = useState<{ msg: string; ok: boolean | null }>({ msg: "", ok: null });
  const [tiles, setTiles] = useState<{ ch: string; used: boolean }[]>(() =>
    (pool[0] ? shuffle(pool[0].word.split("")).map((ch) => ({ ch, used: false })) : [])
  );
  const q = pool[iRef.current];

  useEffect(() => {
    if (pool[0]) getState().total++;
    setCaption(`Start the round — ${pool[0]?.word.length ?? 0} letters to go!`);
    if (getState().timed) startTimer(15, () => {
      const w = pool[iRef.current];
      onAnswer(false); markWrong(w.word); setFb({ msg: `⏰ Time! It was "${w.word}".`, ok: false });
      sfxNo();
      iRef.current++; setTimeout(renderNext, 700);
    });
    return () => clearTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function renderNext() {
    if (iRef.current >= pool.length) return endNow();
    const w = pool[iRef.current];
    setTiles(shuffle(w.word.split("")).map((ch) => ({ ch, used: false })));
    setInput("");
    setFb({ msg: "", ok: null });
    getState().total++;
    bump((v) => v + 1);
    setCaption(`${w.word.length} letters — you can do it!`);
  }

  function check() {
    const g = input.trim().toLowerCase();
    if (!g) return;
    const w = pool[iRef.current];
    if (g === w.word) {
      onAnswer(true); addScore(10); setFb({ msg: "✅ Correct! +XP", ok: true }); react(true, "Correct!");
      iRef.current++; setTimeout(renderNext, 650);
    } else {
      onAnswer(false); react(false, "Almost — try again"); setFb({ msg: "❌ Try again — skip if stuck.", ok: false });
    }
  }
  function skip() {
    const w = pool[iRef.current];
    onAnswer(false); markWrong(w.word); react(false, "Skipped!");
    setFb({ msg: `It was "${w.word}" — ${w.def}`, ok: false });
    iRef.current++; setTimeout(renderNext, 1200);
  }

  return (
    <div className="max-w-lg mx-auto w-full flex flex-col items-center gap-4">
      <div className="text-2xl font-black tracking-widest text-center text-gradient-neon min-h-[2em] break-all leading-snug">
        {tiles.map((t) => t.ch).join(" ").toUpperCase()}
      </div>
      <div className="text-sm text-white/70 text-center min-h-[1.5em]">
        Hint: <b className="text-amber-300">{q?.hint}</b>
        {q && <button onClick={() => speakWord(q.word)} className="ml-2 text-xs px-2 py-1 rounded-full glass hover:bg-white/10">🔊</button>}
      </div>
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") check(); }}
        className="w-full max-w-xs px-4 py-3 rounded-2xl glass-strong text-center font-bold text-lg outline-none focus:border-amber-400/40 focus:ring-2 focus:ring-amber-400/20"
        placeholder="Type the word…" autoFocus spellCheck={false} autoComplete="off" />
      <div className="flex flex-wrap justify-center gap-2 min-h-[3em]">
        {tiles.map((t, i) => (
          <button key={i} disabled={t.used}
            onClick={() => { if (t.used) return; const n = [...tiles]; n[i].used = true; setTiles(n); setInput(input + t.ch); }}
            className={`w-10 h-10 rounded-xl font-bold text-lg transition ${t.used ? "bg-white/5 text-white/25" : "glass-strong hover:bg-white/15 active:scale-95"}`}>
            {t.ch.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <button onClick={check} className="px-6 py-2.5 rounded-full bg-amber-400 text-black font-bold hover:bg-amber-300">Check</button>
        <button onClick={skip} className="px-6 py-2.5 rounded-full glass hover:bg-white/10">Skip</button>
      </div>
      {fb.msg && <div className={`text-center text-sm px-4 py-2 rounded-xl ${fb.ok === true ? "bg-emerald-500/15 text-emerald-300" : fb.ok === false ? "bg-rose-500/15 text-rose-300" : "bg-white/5 text-white/60"}`}>{fb.msg}</div>}
    </div>
  );
}

/* ==================== 2. MATCH ==================== */
export function MatchScreen({ pool }: { pool: Word[] }) {
  const wordsRef = useRef<Word[]>(pool.slice(0, 4));
  const [cards] = useState<{ id: string; t: string; k: string }[]>(() => {
    const words = shuffle(pool.slice(0, 4));
    return shuffle([...words.map(o => ({ id: o.word, t: o.word, k: "w" })), ...shuffle(words.map(o => ({ id: o.word, t: o.def, k: "d" })))]);
  });
  const [selId, setSelId] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [paired, setPaired] = useState<Set<string>>(new Set());
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const selRef = useRef<string | null>(null);
  useGameVersion();

  useEffect(() => {
    wordsRef.current = pool.slice(0, 4);
    if (getState().timed) startTimer(90, endNow);
    setCaption(`Match ${wordsRef.current.length} word — ${wordsRef.current.length * 2} cards!`);
    getState().total = wordsRef.current.length;
    return () => clearTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function click(c: { id: string; t: string; k: string }) {
    if (locked || paired.has(c.t) || selRef.current === c.t) return;
    if (!selRef.current) { selRef.current = c.t; setSelId(c.t); return; }
    const a = selRef.current; selRef.current = null; setSelId(null);
    setLocked(true);
    const aCard = cards.find(x => x.t === a)!;
    if (aCard.id === c.id && aCard.k !== c.k) {
      onAnswer(true); addScore(10); react(true, "Nice match!"); sfxOk();
      const next = new Set(paired).add(a).add(c.t);
      setPaired(next);
      if (next.size >= wordsRef.current.length * 2) setTimeout(endNow, 400);
      else setTimeout(() => setLocked(false), 500);
    } else {
      onAnswer(false); react(false, "Not a pair"); sfxNo();
      setMissed(new Set([a, c.t]));
      setTimeout(() => { setMissed(new Set()); setLocked(false); }, 550);
    }
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-2xl mx-auto w-full">
      {cards.map((c) => {
        const isSel = selId === c.t;
        const isPair = paired.has(c.t);
        const isMiss = missed.has(c.t);
        return (
          <button key={c.k + c.t} disabled={isPair}
            onClick={() => click(c)}
            className={`min-h-[96px] px-3 py-4 rounded-2xl text-sm transition-all flex items-center justify-center text-center
              ${isPair ? "bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 opacity-60" :
                isMiss ? "bg-rose-500/20 border border-rose-400/40" :
                isSel ? "bg-amber-400/20 border border-amber-400/50 text-amber-200" :
                "glass-card hover:bg-white/10"} ${c.k === "w" ? "font-black text-white" : "text-white/80"}`}>
            {c.t}
          </button>
        );
      })}
    </div>
  );
}

/* ==================== 3. QUIZ ==================== */
export function QuizScreen({ pool }: { pool: Word[] }) {
  const [opts, setOpts] = useState<string[]>(() => (pool[0] ? buildOptsInit(pool[0]) : []));
  const [q, setQ] = useState<Word | null>(() => pool[0] ?? null);
  const [locked, setLocked] = useState(false);
  const [reveal, setReveal] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const iRef = useRef(0);
  const [, bump] = useState(0);
  useGameVersion();

  useEffect(() => {
    if (!pool.length) return endNow();
    getState().total++;
    setCaption("Meaning of " + pool[0].word + "?");
    if (getState().timed) startTimer(15, () => {
      const cur = pool[iRef.current];
      onAnswer(false); markWrong(cur.word); sfxNo(); setReveal(cur.def); setLocked(true);
      setTimeout(() => renderQuestion(iRef.current + 1), 900);
    });
    return () => clearTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function buildOptsInit(cur: Word): string[] {
    const dist = shuffle(DB().filter(o => o.word !== cur.word && o.level === getState().diff)).map(o => o.def);
    return shuffle([...dist.slice(0, 3), cur.def]);
  }

  function buildOpts(cur: Word): string[] {
    const dist = shuffle(DB().filter(o => o.word !== cur.word && o.level === getState().diff)).map(o => o.def);
    return shuffle([...dist.slice(0, 3), cur.def]);
  }

  function renderQuestion(i: number) {
    if (i >= pool.length) return endNow();
    const cur = pool[i];
    iRef.current = i;
    setQ(cur); setLocked(false); setPicked(null); setReveal("");
    setOpts(buildOpts(cur));
    getState().total++;
    bump((v) => v + 1);
    setCaption("Meaning of " + cur.word + "?");
    if (getState().timed) startTimer(15, () => {
      onAnswer(false); markWrong(cur.word); sfxNo(); setReveal(cur.def); setLocked(true);
      setTimeout(() => renderQuestion(i + 1), 900);
    });
  }

  function choose(opt: string) {
    if (locked || !q) return;
    clearTimer();
    setLocked(true); setPicked(opt);
    if (opt === q.def) {
      onAnswer(true); addScore(10); react(true, "Correct! +XP");
    } else {
      onAnswer(false); markWrong(q.word); react(false, "Keep going"); setReveal(q.def);
    }
    setTimeout(() => renderQuestion(iRef.current + 1), 900);
  }

  return (
    <div className="max-w-2xl mx-auto w-full flex flex-col gap-4">
      <div className="flex items-center justify-center gap-3">
        <span className="text-3xl font-black text-gradient-neon">{q?.word}</span>
        {q && <button onClick={() => speakWord(q.word)} className="w-10 h-10 rounded-full glass hover:bg-white/10">🔊</button>}
      </div>
      <div className="text-center text-sm text-white/50 min-h-[1.5em]">{reveal ? `It means: ${reveal}` : "Choose the correct meaning"}</div>
      <div className="grid gap-3">
        {opts.map((opt, i) => {
          const isCorrect = q && opt === q.def;
          const showCorrect = locked && isCorrect;
          const showWrong = locked && picked === opt && !isCorrect;
          return (
            <button key={i} disabled={locked}
              onClick={() => choose(opt)}
              className={`flex items-center gap-3 text-left px-4 py-3 rounded-2xl text-sm transition
                ${showCorrect ? "bg-emerald-500/20 border border-emerald-400/40 text-emerald-200" :
                  showWrong ? "bg-rose-500/20 border border-rose-400/40 text-rose-200" :
                  "glass-card hover:bg-white/10"}`}>
              <span className="w-7 h-7 rounded-lg bg-white/10 grid place-items-center font-black text-xs">{String.fromCharCode(65 + i)}</span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}