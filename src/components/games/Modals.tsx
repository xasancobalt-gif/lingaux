// LINGAUX Games — Modals: Settings, Word Library, Achievements.
"use client";
import { useState } from "react";
import type { ReactNode } from "react";
import { getState, setSettings, resetAll, achProg, achPredicate, achFor, customWords, saveCustomList, setTimedNow } from "@/components/games/store";
import { RAW_WORDS, LEVELS, CATS } from "@/lib/gameData";
import type { Mascot, Accent, Word } from "@/lib/gameData";

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
        className="glass-strong rounded-[28px] w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-black">{title}</h2>
          <button onClick={onClose} className="w-9 h-9 rounded-full glass hover:bg-white/10">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-xs font-bold text-white/50 mb-1.5 uppercase tracking-wider">{label}</div>
      {children}
    </div>
  );
}
function pickVoiceURI(accent: Accent): string {
  try {
    const vs = window.speechSynthesis?.getVoices?.() || [];
    const match = vs.find(v => accent === "gb" ? /en-GB/i.test(v.lang) : accent === "au" ? /en-AU/i.test(v.lang) : /en-US/i.test(v.lang));
    return match?.voiceURI || "";
  } catch { return ""; }
}
function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} className={`w-12 h-7 rounded-full transition relative ${on ? "bg-amber-400" : "bg-white/15"}`}>
      <span className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${on ? "left-6" : "left-1"} ${on ? "bg-black/80" : ""}`} />
    </button>
  );
}

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const st = getState();
  const s = st.settings;
  const [name, setName] = useState(s.name);
  const [mascot, setMascot] = useState<Mascot>(s.mascot);
  const [accent, setAccent] = useState<Accent>(s.accent);
  const [rate, setRate] = useState(s.speed);
  const [voice, setVoice] = useState(!!s.voiceURI);
  const [sound, setSound] = useState(s.sound);
  const [timed, setTimed] = useState(st.timed);
  const [custom, setCustom] = useState<string[]>(customWords().map(w => w.word));
  const [cur, setCur] = useState("");

  const saveAll = () => {
    saveCustomList(custom.filter(w => w.trim()));
    setTimedNow(timed);
    setSettings({
      name: name.trim() || "Learner",
      mascot, accent, speed: rate, sound,
      voiceURI: voice ? (pickVoiceURI(accent) || s.voiceURI) : "",
    });
    onClose();
  };

  const MASCOTS: { id: Mascot; name: string; icon: string }[] = [
    { id: "owl", name: "Bookworm Owl", icon: "🦉" },
    { id: "robot", name: "Robo-Reader", icon: "🤖" },
    { id: "dragon", name: "Dragon Nerd", icon: "🐉" },
  ];

  return (
    <Modal title="Settings" onClose={saveAll}>
      <div className="flex flex-col gap-5">
        <Row label="Your name">
          <input value={name} onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl glass-strong text-sm outline-none" placeholder="Learner" />
        </Row>
        <Row label="Mascot">
          <div className="grid grid-cols-3 gap-2">
            {MASCOTS.map(m => (
              <button key={m.id} onClick={() => setMascot(m.id)}
                className={`p-3 rounded-2xl text-center transition ${mascot === m.id ? "bg-amber-400/20 border border-amber-400/50" : "glass hover:bg-white/10"}`}>
                <div className="text-2xl">{m.icon}</div>
                <div className="text-xs mt-1">{m.name}</div>
              </button>
            ))}
          </div>
        </Row>
        <Row label="Voice accent">
          <div className="flex gap-2">
            {(["us", "gb", "au"] as Accent[]).map(a => (
              <button key={a} onClick={() => setAccent(a)}
                className={`px-4 py-2 rounded-full text-sm ${accent === a ? "bg-amber-400 text-black font-bold" : "glass hover:bg-white/10"}`}>
                {a === "us" ? "🇺🇸 US" : a === "gb" ? "🇬🇧 UK" : "🇦🇺 AUS"}
              </button>
            ))}
          </div>
        </Row>
        <Row label={`Speech speed: ${rate.toFixed(1)}×`}>
          <input type="range" min={0.5} max={1.5} step={0.1} value={rate} onChange={(e) => setRate(parseFloat(e.target.value))}
            className="w-full accent-amber-400" />
        </Row>
        <Row label="Voice enabled">
          <Toggle on={voice} onToggle={() => setVoice(!voice)} />
        </Row>
        <Row label="Sound effects">
          <Toggle on={sound} onToggle={() => setSound(!sound)} />
        </Row>
        <Row label="Timed rounds">
          <Toggle on={timed} onToggle={() => setTimed(!timed)} />
        </Row>
        <Row label={`Custom words (${custom.length})`}>
          <div className="flex gap-2">
            <input value={cur} onChange={(e) => setCur(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && cur.trim()) { setCustom(c => [...c, cur.trim().toLowerCase()]); setCur(""); } }}
              className="flex-1 px-3 py-2 rounded-xl glass-strong text-sm outline-none" placeholder="add word + Enter" />
          </div>
          {custom.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {custom.map((w, i) => (
                <span key={i} className="flex items-center gap-1 px-2 py-1 rounded-full glass text-xs">
                  {w}
                  <button onClick={() => setCustom(c => c.filter((_, j) => j !== i))} className="text-white/50 hover:text-rose-300">✕</button>
                </span>
              ))}
            </div>
          )}
        </Row>
        {/* preview */}
        <Row label="Preview">
          <div className="grid grid-cols-3 gap-2 text-center text-xs text-white/50">
            <span>🦉 {name || "Learner"}</span>
            <span>{mascot}</span>
            <span>{accent} · {rate}×</span>
          </div>
        </Row>
        <div className="flex justify-between pt-2">
          <button onClick={() => { resetAll(); onClose(); }}
            className="px-4 py-2 rounded-full bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-sm">Reset progress</button>
          <button onClick={saveAll} className="px-6 py-2 rounded-full bg-amber-400 text-black font-bold hover:bg-amber-300">Save</button>
        </div>
      </div>
    </Modal>
  );
}

export function LibraryModal({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("all");
  const s = getState();
  const known = new Set(s.known);
  const wrong = s.mistakes;
  const words: Word[] = allWords().filter((w) =>
    (level === "all" || w.level === level) &&
    (q === "" || w.word.toLowerCase().includes(q.toLowerCase()) || w.def.toLowerCase().includes(q.toLowerCase()))
  );
  const stars = (w: Word) => known.has(w.word) ? "★★★" : wrong[w.word] ? "★☆☆ 💔" : "★☆☆";

  return (
    <Modal title="Word library" onClose={onClose}>
      <div className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)}
          className="flex-1 px-4 py-2.5 rounded-xl glass-strong text-sm outline-none" placeholder="Search words…" autoFocus />
        <select value={level} onChange={(e) => setLevel(e.target.value)}
          className="px-3 py-2 rounded-xl glass-strong text-sm outline-none text-white">
          {["all", ...Object.keys(LEVELS)].map(l => <option key={l} value={l}>{l === "all" ? "All levels" : l}</option>)}
        </select>
      </div>
      <div className="mt-4 grid gap-2 max-h-[45vh] overflow-y-auto pr-1">
        {words.length === 0 && <div className="text-sm text-white/40 text-center py-8">No words found</div>}
        {words.map(w => (
          <div key={w.word} className="flex items-center gap-3 px-3 py-2 rounded-xl glass">
            <span className="text-sm cursor-help" title={known.has(w.word) ? "Mastered" : "Not mastered"}>{stars(w)}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <b className="text-sm text-white">{w.word}</b>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white/50">{w.cat}</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white/50">{w.level}</span>
              </div>
              <div className="text-xs text-white/50 truncate">{w.def}</div>
            </div>
            <span className="text-[10px] text-white/40">{wrong[w.word] ? `${wrong[w.word]} mistake${wrong[w.word] > 1 ? "s" : ""}` : ""}</span>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export function AchievementsModal({ onClose }: { onClose: () => void }) {
  const s = getState();
  const list = achFor();
  const unlockedCount = Object.keys(s.achievements).length;
  return (
    <Modal title="Achievements" onClose={onClose}>
      <div className="grid sm:grid-cols-2 gap-3">
        {list.map(a => {
          const unlocked = !!s.achievements[a.id];
          const pct = progPct(a.id);
          return (
            <div key={a.id} className={`p-4 rounded-2xl glass ${unlocked ? "ring-1 ring-amber-400/40" : "opacity-80"}`}>
              <div className="flex items-center gap-3">
                <span className="text-2xl">{unlocked ? a.icon : "🔒"}</span>
                <div className="min-w-0">
                  <div className="font-bold text-sm flex items-center gap-2">
                    {a.name}
                    {unlocked && <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">unlocked</span>}
                  </div>
                  <div className="text-xs text-white/50">{a.desc}</div>
                </div>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className={`h-full rounded-full ${unlocked ? "bg-emerald-400" : "bg-gradient-to-r from-amber-400 to-amber-500"}`} style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-1 text-[10px] text-amber-300/80">{unlocked ? "✓" : achProg({ id: a.id })}</div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-white/40">{unlockedCount}/{list.length} unlocked</p>
    </Modal>
  );
}

function progPct(id: string) {
  return achPredicate(id) ? 100 : rawPct(id);
}
function rawPct(id: string) {
  const num = parseFloat(achProg({ id }).split("/")[0]);
  const den = parseFloat(achProg({ id }).split("/")[1] || "10");
  return Math.min(100, den ? Math.round((num / den) * 100) : 0);
}

function allWords(): Word[] {
  const custom = customWords();
  const set = new Set(RAW_WORDS.map(w => w.word));
  const c: Word[] = custom.filter(w => !set.has(w.word)).map(w => ({ word: w.word, hint: w.hint, def: w.def, cat: "Custom", level: w.level }));
  return [...c, ...RAW_WORDS];
}
void CATS;