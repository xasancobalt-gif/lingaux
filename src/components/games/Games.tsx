// LINGAUX Games — orchestrator: header, arena, toasts, confetti, modals, result.
"use client";
import { useState } from "react";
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
    <div className="min-h-screen bg-mesh text-white">
      <Confetti />

      {/* HEADER */}
      <header className="sticky top-0 z-40 glass-strong border-b border-white/10 px-4 py-3 flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 grid place-items-center text-black font-black">W</span>
          <span className="font-black tracking-tight hidden sm:block">Word<span className="text-amber-400">Play</span></span>
        </div>
        <span className="text-[11px] px-2 py-1 rounded-full glass text-white/60 ml-1 hidden md:block">LINGAUX Games</span>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-[11px] px-2 py-1 rounded-full glass text-amber-200">🔥 {streak}d</span>
          <span className="text-[11px] px-2 py-1 rounded-full glass text-amber-200">XP {s.totalXP}</span>
          {game && <span className="text-[11px] px-2 py-1 rounded-full glass text-white/70">⬆ {s.score}</span>}
          <button onClick={() => setModal("settings")} className="w-8 h-8 rounded-full glass grid place-items-center hover:bg-white/15" title="Settings">⚙️</button>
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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-3xl">{GAMES_META[game].icon}</span>
          <div>
            <div className="font-black text-lg leading-none">{GAMES_META[game].name}</div>
            <div className="text-[11px] text-white/40">{GAMES_META[game].tip}</div>
          </div>
        </div>
      </div>
      <div>
        {game === "scramble" && <ScrambleScreen pool={pool} />}
        {game === "match" && <MatchScreen pool={pool} />}
        {game === "quiz" && <QuizScreen pool={pool} />}
        {game === "hangman" && <HangmanScreen pool={pool} />}
        {game === "memory" && <MemoryScreen pool={pool} />}
        {game === "flash" && <FlashScreen pool={pool} />}
        {game === "review" && <ReviewScreen pool={pool} onEmpty={() => { clearLastResult(); exitToHome(); }} />}
      </div>
    </div>
  );
}

function ResultScreen({ last, onHome, onAgain }: { last: { score: number; correct: number; total: number; perfect: boolean }; onHome: () => void; onAgain: () => void }) {
  const acc = last.total ? Math.round((last.correct / last.total) * 100) : 0;
  return (
    <div className="max-w-md mx-auto w-full flex flex-col items-center gap-4 py-10">
      <div className="text-6xl">{last.perfect ? "🏆" : acc >= 60 ? "🎉" : "💪"}</div>
      <h2 className="text-2xl font-black">{last.perfect ? "Perfect round!" : acc >= 60 ? "Well done!" : "Keep practicing!"}</h2>
      <div className="glass-card rounded-[28px] p-6 w-full grid grid-cols-3 gap-3 text-center">
        <div><div className="text-2xl font-black text-amber-300">{last.score}</div><div className="text-[10px] text-white/50">points</div></div>
        <div><div className="text-2xl font-black text-emerald-300">{last.correct}/{last.total}</div><div className="text-[10px] text-white/50">correct</div></div>
        <div><div className="text-2xl font-black text-sky-300">{acc}%</div><div className="text-[10px] text-white/50">accuracy</div></div>
      </div>
      <div className="text-sm text-white/50">Rewards added to your LINGAUX XP ✓</div>
      <div className="flex gap-3">
        <button onClick={onHome} className="px-6 py-2.5 rounded-full glass hover:bg-white/10">Home</button>
        <button onClick={onAgain} className="px-6 py-2.5 rounded-full bg-amber-400 text-black font-bold hover:bg-amber-300">Play again</button>
      </div>
    </div>
  );
}