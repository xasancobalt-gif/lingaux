import Link from "next/link";

export const metadata = {
  title: "How to Stop Saying Um — the Pause Drill | LINGAUX",
  description: "Fillers are failed pauses. The mechanical 3-take drill that cuts 'um' by half in one session — from the LINGAUX 30-day communication method.",
};

export default function LearnStopSayingUm() {
  return (
    <div className="min-h-screen bg-mesh text-white">
      <main className="max-w-[760px] mx-auto px-4 md:px-6 py-10">
        <Link href="/" className="text-xs text-white/60 hover:text-white">← LINGAUX</Link>
        <h1 className="mt-3 font-serif text-3xl md:text-4xl font-bold leading-tight">How to stop saying &ldquo;um&rdquo; — the pause drill</h1>
        <p className="mt-2 text-white/50 text-sm">From the LINGAUX 30-day communication method · 10 min read + drill</p>

        <div className="mt-6 space-y-4 text-sm md:text-base text-white/75 leading-relaxed">
          <p>Fillers are failed pauses. Your brain reaches for &ldquo;um&rdquo; in the exact moment a confident speaker leaves silence — and audiences read silence as thought, never as failure. Studies of perceived competence show pauses <i>increase</i> authority ratings while fillers decrease them. Same airtime, opposite signal.</p>
          <p>The drill is mechanical, not motivational. Record a 2-minute talk. Every time you feel an um forming, close your mouth and count &ldquo;one&rdquo; silently — a 1.5 second pause. The pause will feel enormous to you and invisible to listeners; playback proves this within one session.</p>
          <p>Replace, don&rsquo;t suppress. Suppression (&ldquo;don&rsquo;t say um&rdquo;) keeps your attention on the filler. Replacement (&ldquo;pause 1.5 seconds&rdquo;) gives your brain a competing behavior. Three sessions typically cut fillers by half — and the numbers show it, because measurement creates awareness and awareness creates control.</p>

          <div className="glass-card rounded-2xl p-5 border-amber-400/30">
            <div className="text-xs font-black tracking-widest text-amber-300">YOUR DRILL · 10 MINUTES</div>
            <ul className="mt-3 space-y-2 list-disc list-inside">
              <li>Record 3 two-minute takes on one topic.</li>
              <li>Rule: every um-instinct becomes a 1.5s silent pause.</li>
              <li>Count fillers per take — watch the number fall: Take 1: 14 → Take 3: 6.</li>
            </ul>
          </div>

          <p>Common mistakes: suppressing instead of replacing (keeps attention on the filler), treating pauses as failure (audiences read silence as thought), and fixing everything in one session (pause discipline first — pace and vocal variety are separate drills).</p>
          <p>Why it compounds: one correction fits alongside normal speech within days, becomes automatic within two weeks, and frees working memory for the next fix. That is the whole 30-day method — one weakness per week, compounded.</p>
        </div>

        <div className="mt-8 glass-card rounded-[24px] p-6 border-violet-400/30">
          <div className="text-sm font-bold">Practice this with AI scoring — free</div>
          <p className="mt-1 text-sm text-white/60">Record the drill in LINGAUX Studio: your live transcript gets scanned on-device (fillers, pace), and the AI Triple-Scan scores your real words after the 24-hour detachment lock.</p>
          <Link href="/" className="mt-4 inline-block px-6 py-3 rounded-full bg-white text-black font-bold text-sm">Start the free drill →</Link>
        </div>
      </main>
    </div>
  );
}
