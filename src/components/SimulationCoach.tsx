"use client";

import { useMemo, useState } from "react";
import { ANALYTICS_EVENTS, captureProductEvent } from "@/lib/analytics";

type Track = "career" | "social" | "creator" | "leadership";

type Scenario = {
  title: string;
  context: string;
  pressure: string;
  prompt: string;
  success: string[];
};

const SCENARIOS: Record<Track, Scenario[]> = {
  career: [
    { title: "Interview pressure test", context: "A hiring manager asks why you are the right person for a role you really want.", pressure: "60 seconds • skeptical interviewer", prompt: "You are in a job interview. Answer: Why should we hire you? Give one clear claim, one proof point, and one concise close in 60 seconds.", success: ["Open with the answer", "One concrete proof point", "Finish without trailing off"] },
    { title: "Promotion conversation", context: "Your manager asks what changed since your last review and why your scope should increase.", pressure: "90 seconds • senior manager", prompt: "Make the case for a promotion. State the value you created, quantify one result, and explain the larger responsibility you are ready to own.", success: ["Lead with value", "Use evidence", "Ask clearly"] },
  ],
  social: [
    { title: "New-person conversation", context: "You meet someone interesting at a social event and want to start naturally without sounding rehearsed.", pressure: "45 seconds • no script", prompt: "Start a natural conversation with someone you just met. Use an observation, a low-pressure question, and one short personal detail that gives them something to respond to.", success: ["Warm opening", "Open question", "No over-explaining"] },
    { title: "Tell a memorable story", context: "A group asks about a moment that changed your mind about something.", pressure: "90 seconds • hold attention", prompt: "Tell a 90-second story about a moment that changed your mind. Set the scene quickly, describe the turning point, and end with what changed for you.", success: ["Fast setup", "Clear turning point", "Strong final line"] },
  ],
  creator: [
    { title: "Three-second hook", context: "A viewer is about to scroll. You have one sentence to earn the next 20 seconds.", pressure: "30 seconds • camera-on", prompt: "Deliver a short creator intro. Start with a sharp 3-second hook, explain the tension or curiosity, then promise exactly what the viewer will understand by the end.", success: ["Hook immediately", "Create curiosity", "Specific payoff"] },
    { title: "Explain without rambling", context: "Your audience likes the topic but leaves when explanations become too long.", pressure: "60 seconds • one idea only", prompt: "Explain one useful idea from your niche in 60 seconds. Use: claim, simple example, takeaway. Do not add a second main idea.", success: ["One central idea", "Concrete example", "Clean ending"] },
  ],
  leadership: [
    { title: "Difficult team update", context: "A project is delayed and your team needs clarity without panic or blame.", pressure: "90 seconds • high trust stakes", prompt: "Tell your team a project is delayed by one month. Explain what happened without blaming, what changes now, and what you need from the team next.", success: ["State reality early", "Own the next step", "Create confidence"] },
    { title: "Disagree with authority", context: "A senior leader proposes a plan you think creates unnecessary risk.", pressure: "60 seconds • respectful resistance", prompt: "Disagree with a senior leader professionally. Acknowledge their goal, state your concern in one sentence, support it with evidence, and propose an alternative.", success: ["Respect before resistance", "Concise concern", "Offer an alternative"] },
  ],
};

function normalizeTrack(value?: string): Track {
  if (value === "social" || value === "creator" || value === "leadership") return value;
  return "career";
}

export function SimulationCoach({ focus, track, onStart }: { focus: string; track?: string; onStart: (prompt: string) => void }) {
  const normalizedTrack = normalizeTrack(track);
  const scenarios = useMemo(() => SCENARIOS[normalizedTrack], [normalizedTrack]);
  const [selected, setSelected] = useState(0);
  const scenario = scenarios[selected];

  const start = () => {
    captureProductEvent(ANALYTICS_EVENTS.simulationStarted, {
      track: normalizedTrack,
      focus,
      scenario: scenario.title,
    });
    onStart(`${scenario.prompt}\n\nCurrent training focus: ${focus}. Prioritize this weakness while answering.`);
  };

  return (
    <section className="relative overflow-hidden rounded-[26px] glass-card border-violet-400/20 p-5 md:p-6">
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-500/15 blur-[70px]" />
      <div className="relative grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-black tracking-[0.18em] text-violet-200">
            <span className="rounded-full bg-violet-500/20 px-3 py-1">SIMULATION COACH</span>
            <span className="text-white/35">REAL-WORLD REHEARSAL</span>
          </div>
          <h3 className="mt-4 font-serif text-2xl font-bold md:text-[30px]">Practice the moment that usually makes you hesitate.</h3>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/60">LINGAUX gives you a realistic communication situation and one job: apply this week&apos;s priority skill under pressure. Re-recording later becomes the proof that the training transferred.</p>

          <div className="mt-5 rounded-2xl border border-amber-300/15 bg-amber-300/[0.06] p-4">
            <div className="text-[10px] font-black tracking-[0.2em] text-amber-200">THIS WEEK&apos;S PRIORITY</div>
            <div className="mt-1 text-lg font-bold">{focus}</div>
            <div className="mt-1 text-xs text-white/50">Ignore the urge to fix everything at once. Win on this one behavior first.</div>
          </div>
        </div>

        <div className="rounded-[22px] border border-white/10 bg-black/20 p-4 md:p-5">
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {scenarios.map((item, index) => (
              <button key={item.title} onClick={() => setSelected(index)} className={`shrink-0 rounded-full px-3 py-2 text-xs font-bold transition ${selected === index ? "bg-white text-black" : "glass text-white/65 hover:text-white"}`}>{index + 1}. {item.title}</button>
            ))}
          </div>
          <div className="mt-5 flex items-start justify-between gap-4">
            <div>
              <div className="text-[10px] font-black tracking-[0.18em] text-white/35">SCENARIO</div>
              <h4 className="mt-1 text-xl font-black">{scenario.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{scenario.context}</p>
            </div>
            <div className="shrink-0 rounded-xl glass px-3 py-2 text-right">
              <div className="text-[9px] font-black tracking-widest text-white/35">PRESSURE</div>
              <div className="mt-0.5 max-w-[130px] text-[11px] font-bold text-white/80">{scenario.pressure}</div>
            </div>
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            {scenario.success.map((item, index) => (
              <div key={item} className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <div className="text-[9px] font-black text-emerald-300">0{index + 1}</div>
                <div className="mt-1 text-xs font-bold leading-snug">{item}</div>
              </div>
            ))}
          </div>
          <button onClick={start} className="mt-5 flex w-full items-center justify-between rounded-2xl bg-white px-5 py-3.5 text-left text-black transition hover:bg-zinc-100">
            <span><span className="block text-sm font-black">Enter simulation</span><span className="block text-[11px] text-black/55">Open Studio with this scenario loaded</span></span>
            <span className="text-xl">→</span>
          </button>
        </div>
      </div>
    </section>
  );
}
