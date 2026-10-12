import Link from "next/link";

export const metadata = {
  title: "STAR in 90 Seconds — the Interview Answer Formula | LINGAUX",
  description: "The 15-10-40-25 STAR budget that makes interview answers memorable — with the learned line that separates seniors from juniors.",
};

export default function LearnStar() {
  return (
    <div className="min-h-screen bg-mesh text-white">
      <main className="max-w-[760px] mx-auto px-4 md:px-6 py-10">
        <Link href="/" className="text-xs text-white/60 hover:text-white">← LINGAUX</Link>
        <h1 className="mt-3 font-serif text-3xl md:text-4xl font-bold leading-tight">STAR in 90 seconds — the interview answer formula</h1>
        <p className="mt-2 text-white/50 text-sm">From the LINGAUX Interview OS course · 10 min read + drill</p>

        <div className="mt-6 space-y-4 text-sm md:text-base text-white/75 leading-relaxed">
          <p>STAR — Situation, Task, Action, Result — fails most candidates on <i>proportion</i>, not structure. They spend 60 seconds on situation, 20 on task, 15 on action, and mumble the result. Interviewers weight it in reverse: 80% of their judgment comes from Action and Result.</p>
          <p>Budget 90 seconds precisely: <b className="text-white">15</b> on situation, <b className="text-white">10</b> on task, <b className="text-white">40</b> on action (what YOU did — first person, verbs), <b className="text-white">25</b> on result with a number. Time yourself — without a timer you will always overspend on setup, because setup feels safe.</p>

          <div className="glass-card rounded-2xl p-5 border-violet-400/30">
            <div className="text-xs font-black tracking-widest text-violet-300">THE SPLIT</div>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between glass rounded-xl px-3 py-2"><span>Situation</span><b>15s</b></div>
              <div className="flex justify-between glass rounded-xl px-3 py-2"><span>Task</span><b>10s</b></div>
              <div className="flex justify-between glass rounded-xl px-3 py-2"><span>Action — first person, verbs</span><b>40s</b></div>
              <div className="flex justify-between glass rounded-xl px-3 py-2"><span>Result + number</span><b>25s</b></div>
            </div>
          </div>

          <p>End every STAR with a <b className="text-white">learned line</b>: &ldquo;Since then I always…&rdquo; It converts a past story into future value — which is what the hire is actually buying. The learned line is what separates seniors from juniors: it shows the failure compounded into judgment.</p>
          <p>Example, 90 seconds: &ldquo;Our checkout dropped 12% after a redesign. <i>(15s situation)</i> I owned the recovery. <i>(10s task)</i> I proposed reverting one flow, A/B tested the rest, and shipped the fix in three days. <i>(40s action)</i> Conversion recovered fully in nine days — and since then I always A/B before rolling back anything. <i>(25s result + learned line)</i>&rdquo; Thirty seconds shorter than most answers — and remembered for weeks, because interviewers forget 90% of what candidates say within a day. Except stories, which survive.</p>
        </div>

        <div className="mt-8 glass-card rounded-[24px] p-6 border-violet-400/30">
          <div className="text-sm font-bold">Rehearse it with AI scoring — free</div>
          <p className="mt-1 text-sm text-white/60">Record your 90-second STAR in LINGAUX Studio. The AI scores your delivery and structure from your actual words — and checks your split landed.</p>
          <Link href="/" className="mt-4 inline-block px-6 py-3 rounded-full bg-white text-black font-bold text-sm">Practice the STAR answer →</Link>
        </div>
      </main>
    </div>
  );
}
