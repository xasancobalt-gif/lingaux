// LINGAUX Games — orchestrator: header, arena, toasts, confetti, modals, result.
"use client";
import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { entitlementsFor } from "@/lib/plans";
import {
  useGameVersion, getState, getGoodPool, getLastResult, clearLastResult, exitToHome,
  startGame, getToasts, dismissToast, getCaption, useTimerTick, calcStreak,
} from "@/components/games/store";
import { GAMES_META } from "@/lib/gameData";
import type { GameId } from "@/lib/gameData";
import Home from "@/components/games/Home";
import { SettingsModal, LibraryModal, AchievementsModal } from "@/components/games/Modals";
import MascotScene from "@/components/games/MascotScene";
import Confetti from "@/components/games/Confetti";
import { ScrambleScreen, MatchScreen, QuizScreen } from "@/components/games/screens/quizScramble";
import { HangmanScreen, MemoryScreen, FlashScreen, ReviewScreen } from "@/components/games/screens/restGames";

export default function Games() {
  const { data: session } = useSession();
  const fullGamesUnlocked = entitlementsFor((session?.user as any)?.plan).gamesLevel === "full";
  const s = getState();
  const t = useTimerTick();
  useGameVersion();
  const [modal, setModal] = useState<string | null>(null);
  const toasts = getToasts();
  const game: GameId | null = s.game;
  const last = getLastResult();
  const streak = calcStreak();

  return (
    <div className="min-h-screen games-premium text-white">
      <Confetti />

      {/* PLAYVERSE NAVIGATION */}
      <header className="sticky top-0 z-40 border-b border-cyan-300/10 bg-[#0e1023]/90 backdrop-blur-2xl px-4 sm:px-6 py-3">
        <div className="mx-auto max-w-6xl flex items-center gap-3 flex-wrap">
          <Link href="/games" onClick={()=>{if(game)exitToHome();}} className="flex items-center gap-2 group">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-fuchsia-500 via-violet-500 to-cyan-400 font-black text-white shadow-[0_6px_24px_rgba(168,85,247,.25)]">✦</span>
            <span className="font-black text-base tracking-tight text-white">LINGAUX <span className="games-prism-text">PLAYVERSE</span></span>
          </Link>
          <nav className="ml-auto sm:ml-5 flex items-center gap-1.5 order-3 sm:order-none w-full sm:w-auto overflow-x-auto no-scrollbar" aria-label="Games navigation">
            <Link href="/games" className="rounded-full bg-white/10 border border-white/10 px-3 py-2 text-[11px] font-black hover:bg-white/15">🎮 Hub</Link>
            <Link href="/games/forge" className="rounded-full px-3 py-2 text-[11px] font-bold text-white/65 hover:text-white hover:bg-white/10">🪄 Sentence Forge</Link>
            <Link href="/games/arcade" className="rounded-full px-3 py-2 text-[11px] font-bold text-white/65 hover:text-white hover:bg-white/10">🎯 Skill Arcade</Link>
          </nav>
          <div className="sm:ml-auto flex gap-2 items-center">
            <span title="Practice streak" className="rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-xs font-bold text-amber-200">🔥 {streak}d</span>
            <span title="WordPlay XP" className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs font-bold text-cyan-200">⚡ {s.totalXP}</span>
            <button onClick={()=>setModal("settings")} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/10 hover:bg-white/20" aria-label="Game settings" title="Game settings">⚙️</button>
          </div>
        </div>
      </header>

      {/* TOASTS */}
      <div className="fixed top-16 right-4 z-[60] flex flex-col gap-2 items-end max-w-[80vw]">
        {toasts.map(t1 => (
          <button key={t1.id} onClick={() => dismissToast(t1.id)}
            className={`px-4 py-2.5 rounded-2xl text-sm font-semibold shadow-lg text-left animate-slide-in ${t1.ach ? "bg-amber-400/90 text-black" : "glass-strong"}`}>
            {t1.msg}
          </button>
        ))}
      </div>

      {/* MAIN */}
      <main className="px-4 py-6 pb-28">
        {!game && (
          <Home fullGamesUnlocked={fullGamesUnlocked} onOpenLibrary={() => setModal("library")} onOpenAch={() => setModal("achievements")} />
        )}
        {game && !last && <Arena key={game} game={game} t={t} />}
        {game && last && <ResultScreen last={last} onHome={() => { clearLastResult(); exitToHome(); }} onAgain={() => { clearLastResult(); startGame(last.game); }} />}
      </main>

      {/* MODALS */}
      {modal === "settings" && <SettingsModal onClose={() => setModal(null)} />}
      {modal === "library" && <LibraryModal onClose={() => setModal(null)} />}
      {modal === "achievements" && <AchievementsModal onClose={() => setModal(null)} />}

      {/* ARENA FOOTER BAR */}
      {game && !last && (
        <div className="fixed bottom-0 left-0 right-0 z-40 px-4 pb-4 flex justify-center pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-3 glass-strong rounded-full px-4 py-2.5 shadow-2xl w-full max-w-xl">
            <div className="w-12 h-12 rounded-xl overflow-hidden bg-black/40 shrink-0">
              <MascotScene role="mini" gems={false} className="w-12 h-12" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold leading-none flex items-center gap-2">
                <span>{GAMES_META[game].name}</span>
                {t > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-amber-200 tabular-nums">⏱ {t}s</span>}
              </div>
              <div className="text-xs text-white/50 truncate mt-0.5">{getCaption() || "Good luck!"}</div>
            </div>
            <div className="text-right mr-1 shrink-0">
              <div className="text-lg font-black text-amber-300 leading-none">{s.score}</div>
              <div className="text-[9px] text-white/40">{s.correct}/{s.total}</div>
            </div>
            <button onClick={() => exitToHome()} className="px-3 py-1.5 rounded-full glass text-xs hover:bg-white/15 shrink-0">✕</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Arena({ game, t }: { game: GameId; t: number }) {
  const pool = getGoodPool(game);
  const s = getState();
  void t;
  void s;
  return (
    <div className="max-w-4xl mx-auto w-full flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-br from-[#272049] via-[#15182d] to-[#102e3d] p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-8 -top-16 h-48 w-48 rounded-full bg-fuchsia-500/20 blur-[50px]"/>
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-2xl border border-white/20 bg-white/10 text-4xl shadow-lg">{GAMES_META[game].icon}</div>
            <div><div className="text-xs font-black tracking-widest text-cyan-300">NOW PLAYING · WORDPLAY WORLD</div><h2 className="mt-1 text-2xl sm:text-3xl font-black">{GAMES_META[game].name}</h2><p className="mt-1 text-sm text-white/55">{GAMES_META[game].tip}</p></div>
          </div>
          <div className="flex gap-2">
            <div className="rounded-2xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-center"><div className="text-xl font-black text-amber-200">{s.score}</div><div className="text-[10px] uppercase tracking-widest text-white/55">Points</div></div>
            <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-center"><div className="text-xl font-black text-cyan-200">{s.correct}/{s.total}</div><div className="text-[10px] uppercase tracking-widest text-white/55">Correct</div></div>
          </div>
        </div>
      </div>
      <div className="rounded-[26px] border border-white/10 bg-gradient-to-br from-white/[.075] to-white/[.025] px-4 sm:px-7 py-8 min-h-[270px]">
        {game==="scramble"&&<ScrambleScreen pool={pool}/>}
        {game==="match"&&<MatchScreen pool={pool}/>}
        {game==="quiz"&&<QuizScreen pool={pool}/>}
        {game==="hangman"&&<HangmanScreen pool={pool}/>}
        {game==="memory"&&<MemoryScreen pool={pool}/>}
        {game==="flash"&&<FlashScreen pool={pool}/>}
        {game==="review"&&<ReviewScreen pool={pool} onEmpty={()=>{clearLastResult();exitToHome();}}/>}
      </div>
    </div>
  );
}

function ResultScreen({last,onHome,onAgain}:{last:{score:number;correct:number;total:number;perfect:boolean};onHome:()=>void;onAgain:()=>void}) {
  const acc=last.total?Math.round(last.correct/last.total*100):0;
  return <div className="max-w-2xl mx-auto mt-6 rounded-[32px] overflow-hidden border border-amber-300/20 bg-gradient-to-br from-violet-700/30 via-[#211b3f] to-cyan-900/30 p-7 sm:p-10 text-center">
    <div className="text-6xl games-float">{last.perfect?"🏆":acc>=60?"🎉":"🧠"}</div>
    <div className="mt-5 text-xs tracking-[.22em] text-amber-300 font-black">MISSION COMPLETE</div>
    <h2 className="mt-2 text-3xl sm:text-4xl font-black">{last.perfect?"Perfect round!":acc>=60?"Great quest!":"Keep leveling up!"}</h2>
    <p className="mt-3 text-sm text-white/65">{last.perfect?"Every answer landed. Ready for a harder difficulty?":acc>=60?"You made real progress. A new round helps lock it in.":"A mistake is information. Try a new round to strengthen recall."}</p>
    <div className="mt-7 grid grid-cols-3 gap-3 text-center">
      <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><div className="text-3xl font-black text-amber-300">{last.score}</div><div className="text-[11px] text-white/50">Points earned</div></div>
      <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><div className="text-3xl font-black text-emerald-300">{last.correct}/{last.total}</div><div className="text-[11px] text-white/50">Correct</div></div>
      <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><div className="text-3xl font-black text-cyan-300">{acc}%</div><div className="text-[11px] text-white/50">Accuracy</div></div>
    </div>
    <div className="mt-7 flex flex-wrap justify-center gap-3"><button onClick={onAgain} className="rounded-2xl bg-amber-300 px-7 py-3 font-black text-[#17122a] hover:bg-amber-200">Play again ↻</button><button onClick={onHome} className="rounded-2xl border border-white/20 bg-white/10 px-7 py-3 font-bold hover:bg-white/20">Explore worlds →</button></div>
    <p className="mt-5 text-xs text-white/45">WordPlay achievements and practice XP are retained on this device.</p>
  </div>;
}
