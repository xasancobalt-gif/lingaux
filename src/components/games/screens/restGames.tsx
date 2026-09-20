// LINGAUX Games — screens part 2: Hangman, Memory, Flash, Review.
"use client";
import { useEffect, useRef, useState } from "react";
import {
  useGameVersion, react, setCaption, speakWord, startTimer, clearTimer, onAnswer, addScore,
  markWrong, markRight, markKnown, sfxNo, sfxFlip, getState, bumpDailyKnown, addReviewCorrect,
  endRound, cancelSpeech,
} from "@/components/games/store";
import { shuffle, RAW_WORDS } from "@/lib/gameData";
import type { Word } from "@/lib/gameData";

function endNow() { endRound(); }

/* ==================== 4. HANGMAN ==================== */
const HANG_PARTS = {
  head: '<circle cx="100" cy="62" r="22" fill="#fef3c7" stroke="#b45309" stroke-width="3"/>',
  body: '<line x1="100" y1="84" x2="100" y2="130" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>',
  arm1: '<line x1="100" y1="95" x2="74" y2="115" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>',
  arm2: '<line x1="100" y1="95" x2="126" y2="115" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>',
  leg1: '<line x1="100" y1="130" x2="78" y2="165" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>',
  leg2: '<line x1="100" y1="130" x2="122" y2="165" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>',
};
const HANG_FACES = ["😊", "🙂", "😐", "😟", "😨", "😱", "💀"];

export function HangmanScreen({ pool }: { pool: Word[] }) {
  const [idx, setIdx] = useState(0);
  const [guessedRaw, setGuessed] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState(0);
  const [disabled, setDisabled] = useState<Set<string>>(new Set());
  const [fb, setFb] = useState<{ msg: string; ok: boolean | null }>({ msg: "", ok: null });
  const doneRef = useRef(false);
  useGameVersion();
  const q = pool[idx];
  const word = (q?.word || "").toLowerCase();

  useEffect(() => {
    renderQuestion(0);
    return () => clearTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function renderQuestion(i: number) {
    if (i >= pool.length) return endNow();
    doneRef.current = false;
    setGuessed(new Set());
    setErrors(0);
    setDisabled(new Set());
    setFb({ msg: "", ok: null });
    getState().total++;
    setCaption((pool[i].word.length) + " letters to save me!");
    if (getState().timed) startTimer(15, () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onAnswer(false); markWrong(pool[i].word); setFb({ msg: `⏰ Time! The word was "${pool[i].word}".`, ok: false });
      sfxNo();
      setTimeout(() => { setIdx(i + 1); renderQuestion(i + 1); }, 900);
    });
  }

  function clickKey(ch: string) {
    if (doneRef.current) return;
    setDisabled((d) => new Set(d).add(ch));
    if (word.includes(ch)) {
      setGuessed((g) => new Set(g).add(ch));
      checkWord(new Set(guessedRaw).add(ch));
    } else {
      const e = errors + 1;
      setErrors(e);
      sfxNo();
      if (e >= 6) {
        doneRef.current = true;
        clearTimer();
        onAnswer(false); markWrong(q!.word); react(false, "You saved me — next!");
        setFb({ msg: `💀 Game over — the word was "${q!.word}".`, ok: false });
        setTimeout(() => { setIdx(idx + 1); renderQuestion(idx + 1); }, 1400);
      }
    }
  }

  function checkWord(wg: Set<string>) {
    const full = [...word].every((c) => wg.has(c));
    if (!full) return;
    doneRef.current = true;
    clearTimer();
    onAnswer(true); addScore(10); react(true, "You guessed it!");
    setFb({ msg: "✅ You got it! +XP", ok: true });
    setTimeout(() => { setIdx(idx + 1); renderQuestion(idx + 1); }, 800);
  }

  return (
    <div className="max-w-lg mx-auto w-full flex flex-col items-center gap-4">
      <svg viewBox="0 0 200 190" className="w-52">
        <line x1="40" y1="170" x2="160" y2="170" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
        <line x1="100" y1="170" x2="100" y2="20" stroke="#64748b" strokeWidth="4" />
        <line x1="100" y1="20" x2="155" y2="20" stroke="#64748b" strokeWidth="4" />
        <line x1="155" y1="20" x2="155" y2="40" stroke="#64748b" strokeWidth="4" />
        {(["head", "body", "arm1", "arm2", "leg1", "leg2"] as const).slice(0, errors).map((k) => <g key={k} dangerouslySetInnerHTML={{ __html: HANG_PARTS[k] }} />)}
        <text x="188" y="184" textAnchor="end" fontSize="16" fill="#64748b">{HANG_FACES[Math.min(errors, 6)]}</text>
      </svg>
      <div className="text-2xl font-black tracking-[0.3em] text-white min-h-[1.5em]">
        {word ? [...word].map((c) => (guessedRaw.has(c) ? c.toUpperCase() : "_")).join(" ") : ""}
      </div>
      <div className="text-sm text-white/70 min-h-[1.5em]">
        Hint: <b className="text-amber-300">{q?.hint}</b>
        {q && <button onClick={() => speakWord(q.word)} className="ml-2 text-xs px-2 py-1 rounded-full glass hover:bg-white/10">🔊</button>}
      </div>
      <div className="grid grid-cols-9 gap-1.5 max-w-xl w-full">
        {"abcdefghijklmnopqrstuvwxyz".split("").map((ch) => {
          const used = disabled.has(ch);
          const right = guessedRaw.has(ch);
          return (
            <button key={ch} disabled={used}
              onClick={() => clickKey(ch)}
              className={`h-9 rounded-lg text-sm font-bold transition ${right ? "bg-emerald-500/25 text-emerald-300" : used ? "bg-rose-500/20 text-rose-300 opacity-60" : "glass-strong hover:bg-white/15 active:scale-95"}`}>
              {ch.toUpperCase()}
            </button>
          );
        })}
      </div>
      {fb.msg && <div className={`text-center text-sm px-4 py-2 rounded-xl ${fb.ok === true ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>{fb.msg}</div>}
    </div>
  );
}

/* ==================== 5. MEMORY ==================== */
export function MemoryScreen({ pool }: { pool: Word[] }) {
  const [items] = useState<{ k: string; t: string }[]>(() => {
    const words = shuffle(pool.slice(0, 4));
    return shuffle([...words.map(o => ({ k: o.word, t: o.word })), ...words.map(o => ({ k: o.word, t: o.def }))]);
  });
  const [flips, setFlips] = useState<Set<number>>(new Set());
  const [paired, setPaired] = useState<Set<number>>(new Set());
  const [locked, setLocked] = useState(false);
  const firstRef = useRef<number | null>(null);
  useGameVersion();

  useEffect(() => {
    getState().total = shuffle(pool.slice(0, 4)).length * 2;
    setCaption("Memorize then match!");
    if (getState().timed) startTimer(90, endNow);
    return () => clearTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function flip(i: number) {
    if (locked || paired.has(i) || flips.has(i)) return;
    sfxFlip();
    const next = new Set(flips).add(i);
    setFlips(next);
    if (firstRef.current === null) { firstRef.current = i; return; }
    const a = firstRef.current; firstRef.current = null;
    setLocked(true);
    const ka = items[a].k, kb = items[i].k;
    if (ka === kb) {
      onAnswer(true); addScore(10); react(true, "Matched!");
      const p = new Set(paired).add(a).add(i);
      setPaired(p);
      if (p.size >= items.length) setTimeout(endNow, 450);
      else setTimeout(() => setLocked(false), 500);
    } else {
      onAnswer(false); react(false, "Not a match");
      setTimeout(() => {
        setFlips((f) => { const n = new Set(f); n.delete(a); n.delete(i); return n; });
        setLocked(false);
      }, 750);
    }
  }

  return (
    <div className="grid grid-cols-4 gap-3 max-w-xl mx-auto w-full">
      {items.map((item, i) => {
        const flipped = flips.has(i) || paired.has(i);
        return (
          <button key={i} onClick={() => flip(i)}
            className={`relative h-28 rounded-2xl transition-all ${paired.has(i) ? "opacity-50" : ""}`}>
            <div className={`absolute inset-0 transition-all duration-300 preserve-3d ${flipped ? "[transform:rotateY(180deg)]" : ""}`} style={{ transformStyle: "preserve-3d" }}>
              <div className="absolute inset-0 backface-hidden glass-card grid place-items-center text-3xl" style={{ backfaceVisibility: "hidden" }}>?</div>
              <div className="absolute inset-0 backface-hidden glass-strong grid place-items-center p-2 text-center text-xs font-semibold rounded-2xl" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>{item.t}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/* ==================== 6. FLASH ==================== */
export function FlashScreen({ pool }: { pool: Word[] }) {
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [fb, setFb] = useState<{ msg: string; ok: boolean | null }>({ msg: "", ok: null });
  useGameVersion();
  const q = pool[idx];

  useEffect(() => {
    render(0);
    return () => cancelSpeechNow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function render(i: number) {
    if (i >= pool.length) return endNow();
    setFlipped(false);
    setFb({ msg: "", ok: null });
    getState().total++;
    setCaption("Read it. Tap to flip!");
    speakWord(pool[i].word);
  }
  function cancelSpeechNow() { cancelSpeech(); }

  function known() {
    onAnswer(true); addScore(6); markKnown(q!.word); bumpDailyKnown(); react(true, "Mastered +6!");
    setFb({ msg: "✅ Added to mastered words", ok: true });
    setTimeout(() => { setIdx(idx + 1); render(idx + 1); }, 450);
  }
  function review() {
    onAnswer(false); markWrong(q!.word); react(false, "I'll quiz you later!");
    setFb({ msg: "🔄 Saved — I'll quiz you on this later", ok: false });
    setTimeout(() => { setIdx(idx + 1); render(idx + 1); }, 450);
  }

  return (
    <div className="max-w-lg mx-auto w-full flex flex-col items-center gap-4">
      <div className="text-xs text-white/40">{idx + 1} of {pool.length} · mastered: {getState().known.length}</div>
      <button onClick={() => { setFlipped(!flipped); sfxFlip(); if (!flipped) speakWord(q!.word); }}
        className="w-full h-56 glass-card rounded-[28px] grid place-items-center p-6 cursor-pointer select-none">
        {!flipped ? (
          <div className="text-center">
            <div className="text-3xl font-black text-gradient-neon">{q?.word}</div>
            <div className="mt-3 text-xs text-white/40">tap to flip · 🔉 speaks the word</div>
            <button onClick={(e) => { e.stopPropagation(); speakWord(q!.word); }} className="mt-3 text-xs px-3 py-1.5 rounded-full glass hover:bg-white/10">🔊 Say it again</button>
          </div>
        ) : (
          <div className="text-center">
            <div className="text-2xl font-bold text-emerald-300">{q?.def}</div>
            <div className="mt-3 text-sm text-white/60"><b>Hint:</b> {q?.hint}</div>
            <button onClick={(e) => { e.stopPropagation(); speakWord(q!.word); }} className="mt-3 text-xs px-3 py-1.5 rounded-full glass hover:bg-white/10">🔊 Say it</button>
          </div>
        )}
      </button>
      <div className="flex gap-3">
        <button onClick={review} className="px-6 py-2.5 rounded-full bg-rose-500/20 text-rose-200 hover:bg-rose-500/30 font-bold">🔄 Review later</button>
        <button onClick={known} className="px-6 py-2.5 rounded-full bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30 font-bold">👍 I know it</button>
      </div>
      {fb.msg && <div className={`text-center text-sm px-4 py-2 rounded-xl ${fb.ok === true ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>{fb.msg}</div>}
    </div>
  );
}

/* ==================== 7. REVIEW ==================== */
export function ReviewScreen({ pool, onEmpty }: { pool: Word[]; onEmpty?: () => void }) {
  const [opts, setOpts] = useState<string[]>([]);
  const [q, setQ] = useState<Word | null>(null);
  const [locked, setLocked] = useState(false);
  const [reveal, setReveal] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const iRef = useRef(0);
  const [, bump] = useState(0);
  useGameVersion();

  useEffect(() => {
    if (!pool.length) {
      onEmpty?.();
      return;
    }
    renderQuestion(0);
    return () => clearTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function renderQuestion(i: number) {
    if (i >= pool.length) return endNow();
    const cur = pool[i];
    iRef.current = i;
    setQ(cur); setLocked(false); setPicked(null); setReveal("");
    const dist = shuffle(RAW_WORDS.filter(o => o.word !== cur.word && o.level === cur.level)).map(o => o.def);
    setOpts(shuffle([...dist.slice(0, 3), cur.def]));
    getState().total++;
    bump((v) => v + 1);
    setCaption("Let's crush this mistake!");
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
      onAnswer(true); addScore(10); markRight(q.word); addReviewCorrect(); react(true, "Cracked it!");
    } else {
      onAnswer(false); markWrong(q.word); react(false, "Almost"); setReveal(q.def);
    }
    setTimeout(() => renderQuestion(iRef.current + 1), 900);
  }

  return (
    <div className="max-w-2xl mx-auto w-full flex flex-col gap-4">
      <div className="flex items-center justify-center gap-3">
        <span className="text-3xl font-black text-gradient-neon">{q?.word}</span>
        {q && <button onClick={() => speakWord(q.word)} className="w-10 h-10 rounded-full glass hover:bg-white/10">🔊</button>}
        <span className="text-xs px-2 py-1 rounded-full glass text-amber-200">review {iRef.current + 1}/{pool.length}</span>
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