"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  useGameVersion, getState, getMeta, calcStreak, todaysQuests, questProgFor,
  claimQuest, startGame, setCat, setDiff, toggleTimed, setSettings, masCelebrate,
} from "@/components/games/store";
import { GAME_IDS, GAMES_META, CATS, LEVELS, levelIndex } from "@/lib/gameData";
import type { GameId, Mascot } from "@/lib/gameData";
import MascotScene from "@/components/games/MascotScene";

const COMPANIONS: {id:Mascot; name:string; emoji:string; skill:string; tint:string}[] = [
  {id:"owl",name:"Nova",emoji:"🦉",skill:"Wisdom keeper",tint:"text-amber-300"},
  {id:"robot",name:"Bolt",emoji:"🤖",skill:"Logic explorer",tint:"text-cyan-300"},
  {id:"dragon",name:"Ember",emoji:"🐉",skill:"Brave storyteller",tint:"text-rose-300"},
];
const CLASSICS: Record<GameId,{world:string; gradient:string; border:string; desc:string; tag:string}> = {
  scramble:{world:"Word Reactor",gradient:"from-fuchsia-500/25 via-fuchsia-900/10 to-transparent",border:"hover:border-fuchsia-400/50",desc:"Rebuild mysterious words from scattered letters.",tag:"SPELLING"},
  match:{world:"Link Lab",gradient:"from-cyan-500/25 via-cyan-900/10 to-transparent",border:"hover:border-cyan-400/50",desc:"Connect words with their meanings before time runs out.",tag:"MEANING"},
  quiz:{world:"Brain Blitz",gradient:"from-violet-500/25 via-violet-900/10 to-transparent",border:"hover:border-violet-400/50",desc:"Make rapid vocabulary decisions and build a streak.",tag:"VOCAB"},
  hangman:{world:"Mystery Vault",gradient:"from-orange-500/25 via-orange-900/10 to-transparent",border:"hover:border-orange-400/50",desc:"Decode the word one letter at a time.",tag:"DEDUCTION"},
  memory:{world:"Memory Matrix",gradient:"from-emerald-500/25 via-emerald-900/10 to-transparent",border:"hover:border-emerald-400/50",desc:"Train recall by flipping and matching hidden pairs.",tag:"MEMORY"},
  flash:{world:"Knowledge Deck",gradient:"from-amber-500/25 via-amber-900/10 to-transparent",border:"hover:border-amber-400/50",desc:"Learn new words at your own pace.",tag:"LEARNING"},
  review:{world:"Comeback Chamber",gradient:"from-rose-500/25 via-rose-900/10 to-transparent",border:"hover:border-rose-400/50",desc:"Turn previous mistakes into lasting knowledge.",tag:"MASTERY"},
};

export default function Home({ fullGamesUnlocked,onOpenLibrary,onOpenAch }:{
  fullGamesUnlocked:boolean;onOpenLibrary:()=>void;onOpenAch:()=>void;
}) {
  useGameVersion();
  const { data:account }=useSession();
  const [cloud,setCloud]=useState<{xp:number;dailyXp:number;dailyCap:number;level:number;recommended:Record<string,string>;byGame:Record<string,{plays:number;accuracy:number}>}|null>(null);
  useEffect(()=>{
    if(!account?.user?.email){setCloud(null);return;}
    let active=true;
    fetch("/api/games/result",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{if(active&&j?.ok)setCloud(j);}).catch(()=>{});
    return()=>{active=false;};
  },[account?.user?.email]);
  const s=getState(), m=getMeta(), quests=todaysQuests(), streak=calcStreak();
  const [category,setCategory]=useState(s.cat==="All words"?"all":s.cat||"all");
  const companion=COMPANIONS.find(x=>x.id===s.settings.mascot)||COMPANIONS[0];
  const idx=levelIndex(s.totalXP), tier=LEVELS[idx]||LEVELS[0], next=LEVELS[idx+1];
  const progress=next?Math.min(100,Math.max(0,100*(s.totalXP-tier.xp)/(next.xp-tier.xp))):100;
  const questsCompleted=quests.filter(q=>m.daily.claimed.includes(q.idx)).length;
  const launch=(game:GameId,locked:boolean)=>{
    if(locked){window.location.href="/?paywall=1&source=games";return;}
    setCat(category);startGame(game);
  };
  return <div className="games-premium mx-auto max-w-6xl space-y-6">
    <section className="games-hero relative isolate overflow-hidden rounded-[32px] border border-violet-400/20 bg-[#111026]">
      <div className="pointer-events-none absolute inset-0 games-grid opacity-40"/>
      <div className="pointer-events-none absolute -left-24 -top-32 h-96 w-96 rounded-full bg-violet-600/30 blur-[90px]"/>
      <div className="pointer-events-none absolute right-0 bottom-0 h-72 w-80 rounded-full bg-cyan-500/20 blur-[95px]"/>
      <div className="relative grid min-h-[420px] lg:grid-cols-[1.1fr_0.9fr]">
        <div className="z-10 flex flex-col justify-center p-6 sm:p-9 lg:p-11">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-[11px] font-black tracking-[.18em] text-cyan-200">
            <span className="h-2 w-2 rounded-full bg-emerald-400 games-pulse"/> LINGAUX ADVENTURE HUB
          </div>
          <h1 className="mt-6 max-w-[590px] text-[38px] sm:text-[53px] lg:text-[59px] font-black leading-[.99] tracking-[-.045em]">Learn English.<br/><span className="games-prism-text">Play your way</span><span className="text-amber-300"> up.</span></h1>
          <p className="mt-5 max-w-[510px] text-sm sm:text-base leading-relaxed text-white/70">Discover game worlds, solve real-life English challenges, and earn your way toward stronger communication. Every round is a little more confidence.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/games/forge" className="games-primary-button inline-flex items-center justify-center gap-2 rounded-2xl bg-[#f8d568] px-6 py-3.5 font-black text-[#181326] shadow-[0_12px_30px_rgba(250,204,21,.16)] hover:-translate-y-0.5 transition-transform">⚡ Start an adventure <span aria-hidden="true">↗</span></Link>
            <Link href="/games/arcade" className="inline-flex items-center justify-center rounded-2xl border border-white/20 bg-white/10 px-5 py-3.5 font-bold text-white hover:bg-white/15 transition">Explore skill worlds →</Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-3 text-xs">
            <span className="rounded-full bg-white/10 border border-white/10 px-3 py-2 text-amber-200">🔥 {streak} day streak</span>
            <span className="rounded-full bg-white/10 border border-white/10 px-3 py-2 text-cyan-200">⚡ {s.totalXP.toLocaleString()} XP</span>
            <span className="rounded-full bg-white/10 border border-white/10 px-3 py-2 text-emerald-200">🏆 {Object.keys(s.achievements||{}).length} badges</span>
          </div>
        </div>
        <div className="relative min-h-[310px] lg:min-h-[420px] flex flex-col justify-end overflow-hidden">
          <div className="pointer-events-none absolute inset-x-12 top-8 bottom-10 rounded-full bg-gradient-to-b from-purple-500/20 to-cyan-500/10 blur-3xl"/>
          <div className="absolute inset-x-6 top-3 bottom-[58px] sm:top-2"><MascotScene role="home" tilt={0.16} zoom={600} className="h-full w-full"/></div>
          <div className="pointer-events-none absolute top-5 left-5 rounded-2xl border border-white/15 bg-[#1a1832]/70 backdrop-blur-md p-3 games-float"><div className="text-[10px] uppercase tracking-widest text-white/60">YOUR GUIDE</div><div className={"mt-1 text-sm font-black "+companion.tint}>{companion.name} <span className="text-white/70 font-medium">• {companion.skill}</span></div></div>
          <div className="relative mx-4 mb-4 flex items-center justify-between gap-2 rounded-2xl border border-white/15 bg-[#15152d]/85 p-2.5 backdrop-blur-xl">
            <span className="pl-2 text-xs font-semibold text-white/65 hidden sm:block">Choose a 3D guide</span>
            <div className="flex gap-1.5 justify-end flex-1">
              {COMPANIONS.map(hero=><button key={hero.id} onClick={()=>{setSettings({mascot:hero.id});masCelebrate();}} title={"Choose "+hero.name} aria-label={"Choose "+hero.name+" as your guide"} aria-pressed={companion.id===hero.id} className={"flex min-w-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition border "+(companion.id===hero.id?"border-cyan-300/60 bg-cyan-400/20 text-white":"border-transparent hover:bg-white/10 text-white/65")}>{hero.emoji}<span className="hidden sm:inline">{hero.name}</span></button>)}
            </div>
          </div>
        </div>
      </div>
    </section>

    {account?.user?.email&&<section aria-label="Synced game account" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/20 bg-cyan-400/[.055] px-4 py-3">
      <div className="flex items-center gap-2 text-xs sm:text-sm">
        <span className="text-lg">☁</span>
        <span className="font-black text-cyan-200">ACCOUNT PROGRESS</span>
        <span className="text-white/70">{cloud ? cloud.xp.toLocaleString()+" account XP" : "Loading account progress…"}</span>
      </div>
      <div className="flex items-center gap-3 text-xs text-white/65">
        {cloud&&<><span>Today: {cloud.dailyXp}/{cloud.dailyCap} XP</span><span>Recommended Sentence Forge: <b className="text-cyan-200 capitalize">{cloud.recommended?.forge||"beginner"}</b></span></>}
        <button onClick={()=>fetch("/api/games/result",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{if(j?.ok)setCloud(j);}).catch(()=>{})} className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 hover:bg-white/15">Refresh ↻</button>
      </div>
    </section>}
        <section className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr]">
      <div className="relative overflow-hidden rounded-3xl border border-amber-300/20 bg-gradient-to-br from-amber-500/15 to-[#19152c] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3"><span className="text-xs font-black tracking-widest text-amber-300">YOUR ADVENTURER LEVEL</span><span className="text-2xl">{tier.icon}</span></div>
        <div className="mt-3 flex items-end gap-3"><div className="font-black text-4xl">{String(idx+1).padStart(2,"0")}</div><div className="pb-1"><div className="font-bold">{tier.name}</div><div className="text-xs text-white/55">{next?(next.xp-s.totalXP)+" XP to "+next.name:"Highest level unlocked"}</div></div></div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to next game level"><div className="h-full rounded-full bg-gradient-to-r from-yellow-400 via-orange-300 to-fuchsia-400 transition-all duration-500" style={{width:progress+"%"}}/></div>
      </div>
      <div className="rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/10 to-[#15192c] p-5 sm:p-6"><div className="text-xs font-black tracking-widest text-emerald-300">TODAY'S MISSIONS</div><div className="mt-3 text-4xl font-black">{questsCompleted}<span className="text-xl text-white/35">/{quests.length}</span></div><p className="mt-1 text-xs text-white/55">Claim rewards when objectives are complete.</p><a href="#missions" className="mt-4 inline-flex text-sm font-bold text-emerald-300 hover:underline">View missions →</a></div>
      <div className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/10 to-[#15192c] p-5 sm:p-6"><div className="text-xs font-black tracking-widest text-cyan-300">YOUR LEARNING VAULT</div><div className="mt-3 text-4xl font-black">{s.known.length}<span className="ml-2 text-base text-white/50">words</span></div><p className="mt-1 text-xs text-white/55">Saved as learned in WordPlay.</p><button onClick={onOpenLibrary} className="mt-4 text-sm font-bold text-cyan-300 hover:underline">Open word library →</button></div>
    </section>

    <section aria-label="Featured game worlds">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><div className="text-xs font-black tracking-[.2em] text-fuchsia-300">CHOOSE YOUR WORLD</div><h2 className="mt-2 text-2xl md:text-3xl font-black">Your next adventure awaits</h2></div><span className="text-xs text-white/45">Learn through play, not just memorization</span></div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Link href="/games/forge" className="group relative flex min-h-[320px] flex-col overflow-hidden rounded-[28px] border border-fuchsia-400/35 bg-gradient-to-br from-fuchsia-700/45 via-[#271542] to-[#101324] p-6 hover:-translate-y-1 transition-transform">
          <span className="pointer-events-none absolute -right-10 -top-12 text-[180px] opacity-25 blur-[1px] group-hover:rotate-12 transition-transform">🧩</span>
          <div className="flex justify-between items-center"><span className="rounded-full bg-white/15 border border-white/15 px-3 py-1.5 text-[10px] font-black tracking-widest">01 / SENTENCE LAB</span><span className="text-amber-200 text-xs">NEW ✦</span></div>
          <div className="mt-auto relative"><div className="text-5xl mb-3 games-float">🪄</div><h3 className="text-2xl font-black">Sentence Forge</h3><p className="mt-2 text-sm text-white/70 leading-relaxed">Build real English sentences from floating word tiles. Unlock harder grammar and sharpen speed.</p><span className="mt-4 inline-flex rounded-xl bg-white px-4 py-2.5 text-sm font-black text-[#221334]">Enter world →</span></div>
        </Link>
        <Link href="/games/arcade" className="group relative flex min-h-[320px] flex-col overflow-hidden rounded-[28px] border border-cyan-400/30 bg-gradient-to-br from-cyan-700/40 via-[#103448] to-[#101324] p-6 hover:-translate-y-1 transition-transform">
          <span className="pointer-events-none absolute -right-10 -top-10 text-[170px] opacity-20 group-hover:-rotate-12 transition-transform">🎯</span>
          <div className="flex justify-between items-center"><span className="rounded-full bg-white/15 border border-white/15 px-3 py-1.5 text-[10px] font-black tracking-widest">02 / SKILL QUESTS</span><span className="text-cyan-100 text-xs">4 GAME MODES</span></div>
          <div className="mt-auto relative"><div className="text-5xl mb-3 games-float">🎭</div><h3 className="text-2xl font-black">Skill Arcade</h3><p className="mt-2 text-sm text-white/70 leading-relaxed">Master conversation, grammar, listening, and social confidence through real-life scenarios.</p><span className="mt-4 inline-flex rounded-xl bg-white px-4 py-2.5 text-sm font-black text-[#123340]">Explore quests →</span></div>
        </Link>
        <a href="#wordplay" className="group relative flex min-h-[320px] flex-col overflow-hidden rounded-[28px] border border-amber-400/30 bg-gradient-to-br from-amber-600/30 via-[#36213b] to-[#121325] p-6 hover:-translate-y-1 transition-transform">
          <span className="pointer-events-none absolute -right-10 -top-12 text-[180px] opacity-20 group-hover:rotate-12 transition-transform">🏆</span>
          <div className="flex justify-between items-center"><span className="rounded-full bg-white/15 border border-white/15 px-3 py-1.5 text-[10px] font-black tracking-widest">03 / WORD UNIVERSE</span><span className="text-amber-200 text-xs">7 CLASSIC GAMES</span></div>
          <div className="mt-auto relative"><div className="text-5xl mb-3 games-float">🎮</div><h3 className="text-2xl font-black">WordPlay Worlds</h3><p className="mt-2 text-sm text-white/70 leading-relaxed">Seven reimagined vocabulary missions. Race the clock, solve puzzles, and recover from mistakes.</p><span className="mt-4 inline-flex rounded-xl bg-white px-4 py-2.5 text-sm font-black text-[#312315]">Choose a classic →</span></div>
        </a>
      </div>
    </section>

    <section id="wordplay" className="scroll-mt-24 rounded-[28px] border border-white/10 bg-[#111123]/70 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><div className="text-xs tracking-widest font-black text-amber-300">WORDPLAY UNIVERSE</div><h2 className="mt-1 text-2xl font-black">Pick a challenge</h2><p className="mt-1 text-sm text-white/55">Seven classic games, new look. Your scores stay with you.</p></div>
        <div className="rounded-2xl bg-white/[.05] border border-white/10 p-2 flex flex-wrap items-center gap-1">
          {(["easy","medium","hard"] as const).map(d=><button key={d} aria-pressed={s.diff===d} onClick={()=>setDiff(d)} className={"rounded-xl px-3 py-2 text-xs font-bold capitalize transition "+(s.diff===d?"bg-white text-black":"text-white/65 hover:bg-white/10")}>{d==="medium"?"Intermediate":d==="hard"?"Advanced":"Beginner"}</button>)}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="game-category">Vocabulary category</label>
          <select id="game-category" value={category} onChange={e=>setCategory(e.target.value)} className="rounded-xl border border-white/15 bg-[#202036] px-4 py-2.5 text-xs font-bold text-white">
            {CATS.map(c=><option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
          <button onClick={toggleTimed} aria-pressed={s.timed} className={"rounded-xl border px-4 py-2.5 text-xs font-bold "+(s.timed?"border-rose-400/50 bg-rose-400/15 text-rose-100":"border-white/15 bg-white/5 text-white/70")}>{s.timed?"⏱ Timed ON":"♾ Relaxed mode"}</button>
        </div>
        <button onClick={onOpenAch} className="text-sm font-bold text-amber-300 hover:underline">🏆 Achievement vault →</button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {GAME_IDS.map(id=>{const item=CLASSICS[id],g=GAMES_META[id],locked=!fullGamesUnlocked&&!["scramble","match","quiz"].includes(id);return <button key={id} onClick={()=>launch(id,locked)} className={"group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br "+item.gradient+" "+item.border+" p-4 text-left transition-all hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-cyan-300"}>
          <div className="flex items-center justify-between"><span className="text-[10px] font-black tracking-widest text-white/55">{item.tag}</span><span className={"rounded-full px-2 py-1 text-[10px] font-black "+(locked?"bg-amber-300/90 text-black":"bg-white/10 text-white/70")}>{locked?"PLUS 🔒":"BEST "+(s.best?.[id]||0)}</span></div>
          <div className="mt-4 text-4xl transition-transform group-hover:scale-110 inline-block">{g.icon}</div>
          <h3 className="mt-3 text-lg font-black">{item.world}</h3>
          <p className="mt-1 min-h-[42px] text-xs leading-relaxed text-white/60">{item.desc}</p>
          <div className="mt-4 flex items-center justify-between text-xs font-bold"><span className="text-white/50">{m.playedByGame?.[id]||0} rounds played</span><span className="text-cyan-200">{locked?"Unlock →":"Play now ↗"}</span></div>
        </button>;})}
      </div>
    </section>

    <section id="missions" className="scroll-mt-24 grid gap-4 lg:grid-cols-[1.25fr_.75fr]">
      <div className="rounded-[28px] border border-emerald-400/15 bg-[#111c24]/80 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2"><div><div className="text-xs font-black tracking-widest text-emerald-300">DAILY MISSIONS</div><h2 className="mt-1 text-xl font-black">Small wins. Big progress.</h2></div><span className="rounded-xl bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-200">{questsCompleted}/{quests.length} claimed</span></div>
        <div className="mt-5 space-y-3">{quests.map(q=>{const done=m.daily.claimed.includes(q.idx),n=questProgFor(q),ready=n>=q.target;return <div key={q.idx} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.035] p-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-300/10 text-2xl">{q.icon}</span>
          <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><div className="truncate text-sm font-bold">{q.name}</div><span className="text-xs font-black text-emerald-200">+{q.xp} XP</span></div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400" style={{width:Math.min(100,100*n/q.target)+"%"}}/></div>
          <p className="mt-1 text-[11px] text-white/55">{n}/{q.target} • {q.metric==="correct"?"correct answers":q.metric==="played"?"games played":q.metric==="gamesN"?"different games":q.metric==="reviewed"?"mistakes reviewed":q.metric==="known"?"words learned":q.metric==="xp"?"XP earned":"answer streak"}</p></div>
          <button disabled={done||!ready} onClick={()=>claimQuest(q.idx)} className={"rounded-xl px-3 py-2 text-xs font-black transition "+(done?"bg-emerald-500/15 text-emerald-300":ready?"bg-emerald-300 text-[#062b25] hover:bg-emerald-200":"bg-white/10 text-white/40")} aria-label={"Claim "+q.name}>{done?"✓ Claimed":ready?"Claim":"Locked"}</button>
        </div>;})}</div>
      </div>
      <div className="rounded-[28px] border border-violet-400/15 bg-[#17152c]/85 p-5 sm:p-6">
        <div className="text-xs tracking-widest font-black text-violet-300">YOUR ADVENTURE LOG</div>
        <h2 className="mt-1 text-xl font-black">Consistency creates fluency</h2>
        <div className="mt-5"><CalendarGrid /></div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white/5 p-3"><div className="text-xl font-black text-amber-200">{m.bestStreak||0}</div><div className="text-[11px] text-white/55">Best answer streak</div></div>
          <div className="rounded-xl bg-white/5 p-3"><div className="text-xl font-black text-cyan-200">{m.daily.xp||0}</div><div className="text-[11px] text-white/55">XP gained today</div></div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2"><button onClick={onOpenLibrary} className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/15">📚 Word library</button><button onClick={onOpenAch} className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/15">🎖 My badges</button></div>
      </div>
    </section>
    <p className="pb-4 text-center text-xs text-white/40">Explore at your own pace. WordPlay progress stays saved on this device; bonus skill worlds track practice separately.</p>
  </div>;
}
function CalendarGrid(){
  const m=getMeta(),hist=m.history||{}, now=new Date(),year=now.getFullYear(),month=now.getMonth();
  const days=new Date(year,month+1,0).getDate();
  const offset=new Date(year,month,1).getDay();
  const cells=Array.from({length:offset+days},(_,i)=>i<offset?null:i-offset+1);
  return <div><div className="mb-3 text-sm font-bold">{now.toLocaleDateString("en-US",{month:"long",year:"numeric"})} · activity</div>
    <div className="grid grid-cols-7 gap-1.5">{["S","M","T","W","T","F","S"].map((d,i)=><div key={i} className="text-center text-[10px] text-white/45">{d}</div>)}
      {cells.map((day,i)=>{if(day===null)return <div key={"blank"+i}/>;const key=year+"-"+String(month+1).padStart(2,"0")+"-"+String(day).padStart(2,"0"),xp=hist[key]||0;return <div key={key} title={key+": "+xp+" XP"} aria-label={key+": "+xp+" XP"} className={"aspect-square rounded-md border border-white/5 "+(xp>150?"bg-amber-300":xp>60?"bg-amber-500/85":xp>0?"bg-cyan-400/45":"bg-white/5")}/>;})}
    </div><p className="mt-3 text-xs text-white/45">Every practice day counts. Darker blocks show XP recorded on this device.</p>
  </div>;
}
