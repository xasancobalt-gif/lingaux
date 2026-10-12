"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { syncGameRound, flushPendingGameRounds } from "@/lib/game-progress-sync";
import { useSession } from "next-auth/react";
import MascotScene from "@/components/games/MascotScene";
import { masHappy, masThink, masCelebrate } from "@/components/games/store";

type Level="beginner"|"intermediate"|"advanced";
type Mission={id:string;level:Level;world:string;scenario:string;hint:string;tokens:string[];explain:string};
type Session={roundId:string;level:Level;deck:Mission[];at:number;selection:number[];attempts:number;revealed:boolean;success:boolean;hintUsed:boolean;points:number;combo:number;hearts:number;correct:number;feedback:string};
type RecordItem={date:string;level:Level;correct:number;total:number;points:number;stars:number};
const LEVELS:{id:Level;name:string;title:string;accent:string;info:string}[]=[
  {id:"beginner",name:"Beginner",title:"Starter Kingdom",accent:"text-emerald-300",info:"Build everyday sentences"},
  {id:"intermediate",name:"Intermediate",title:"City of Stories",accent:"text-cyan-300",info:"Master real-life conversation"},
  {id:"advanced",name:"Advanced",title:"Master's Citadel",accent:"text-fuchsia-300",info:"Handle subtle and complex ideas"},
];
const MISSIONS:Mission[]=[
  {id:"b1",level:"beginner",world:"Coffee Corner",scenario:"Politely order a hot drink.",hint:"Start with 'Could'.",tokens:["Could","I","have","a","cup","of","tea,","please?"],explain:"'Could I have...?' makes a friendly, polite request."},
  {id:"b2",level:"beginner",world:"Daily Life",scenario:"Tell someone about your routine.",hint:"Start with 'I'.",tokens:["I","usually","wake","up","at","six","o'clock."],explain:"Adverbs of frequency like 'usually' commonly appear before the main verb."},
  {id:"b3",level:"beginner",world:"First Meetings",scenario:"Ask a new friend where they live.",hint:"Question starts 'Where'.",tokens:["Where","do","you","live?"],explain:"Present simple questions with 'you' use the helper verb 'do'."},
  {id:"b4",level:"beginner",world:"Travel Street",scenario:"Ask for help finding a station.",hint:"Start with 'Excuse'.",tokens:["Excuse","me,","where","is","the","station?"],explain:"'Excuse me' introduces a polite question; 'where is' asks for a location."},
  {id:"b5",level:"beginner",world:"Weekend Park",scenario:"Tell someone what you did last weekend.",hint:"Use the past tense 'visited'.",tokens:["I","visited","my","grandparents","last","weekend."],explain:"Completed past events use the simple past tense."},
  {id:"b6",level:"beginner",world:"Learning Lab",scenario:"Explain a simple ability.",hint:"Put 'can' before the action.",tokens:["She","can","speak","three","languages."],explain:"After 'can', use the base form of the verb: 'speak'."},
  {id:"b7",level:"beginner",world:"Friendship Square",scenario:"Invite a friend for a walk.",hint:"Start with 'Would'.",tokens:["Would","you","like","to","go","for","a","walk?"],explain:"'Would you like to...' is a gentle invitation."},
  {id:"b8",level:"beginner",world:"Shopping Lane",scenario:"Ask how much something costs.",hint:"Start with 'How'.",tokens:["How","much","does","this","jacket","cost?"],explain:"Use 'does' to ask about a single item's price."},
  {id:"b9",level:"beginner",world:"Family Home",scenario:"Describe what is on a table.",hint:"Begin with 'There'.",tokens:["There","are","three","books","on","the","table."],explain:"For plural objects, use 'there are'."},
  {id:"i1",level:"intermediate",world:"Meeting Room",scenario:"Politely ask for more time on a task.",hint:"Open with 'Could'.",tokens:["Could","we","move","the","deadline","to","Friday?"],explain:"'Could we...?' softens a request while making the action precise."},
  {id:"i2",level:"intermediate",world:"Interview City",scenario:"Describe a skill you have developed over time.",hint:"Use 'have been'.",tokens:["I","have","been","improving","my","English","for","months."],explain:"Present perfect continuous connects a past start with an activity continuing now."},
  {id:"i3",level:"intermediate",world:"Busy Office",scenario:"Explain that you finished one task before another.",hint:"Begin with 'I had'.",tokens:["I","had","finished","the","report","before","the","meeting."],explain:"Past perfect marks an earlier action relative to another past event."},
  {id:"i4",level:"intermediate",world:"Weekend Plans",scenario:"Suggest postponing dinner.",hint:"Begin 'Would you'.",tokens:["Would","you","mind","moving","dinner","to","tomorrow?"],explain:"After 'would you mind', use the -ing form: 'moving'."},
  {id:"i5",level:"intermediate",world:"Travel Desk",scenario:"Explain a condition for traveling.",hint:"Start with 'If'.",tokens:["If","the","weather","improves,","we","will","go","hiking."],explain:"First conditional: 'if + present', then 'will + verb'."},
  {id:"i6",level:"intermediate",world:"Support Center",scenario:"Politely ask for clarification.",hint:"Start with 'Could'.",tokens:["Could","you","explain","what","you","mean","by","that?"],explain:"An embedded question keeps normal word order: 'what you mean'."},
  {id:"i7",level:"intermediate",world:"Creative Studio",scenario:"Explain why a simple analogy helps.",hint:"Begin with 'An'.",tokens:["An","analogy","can","make","a","complex","idea","easier","to","understand."],explain:"A clear subject + modal + verb describes a general possibility."},
  {id:"i8",level:"intermediate",world:"Project Hub",scenario:"State something you have just completed.",hint:"Start with 'We'.",tokens:["We","have","already","sent","the","updated","proposal."],explain:"'Already' commonly sits between 'have' and the past participle."},
  {id:"i9",level:"intermediate",world:"Social Street",scenario:"Contrast your nervousness with an outcome.",hint:"Start with 'Although'.",tokens:["Although","I","was","nervous,","I","enjoyed","the","conversation."],explain:"'Although' introduces a contrast with a full clause."},
  {id:"a1",level:"advanced",world:"Boardroom Peak",scenario:"Explain that a decision depends on stronger data.",hint:"Start with 'Before'.",tokens:["Before","we","commit,","we","should","validate","the","underlying","assumptions."],explain:"Placing the condition first creates a clear, measured recommendation."},
  {id:"a2",level:"advanced",world:"Diplomacy Hall",scenario:"Disagree without dismissing someone.",hint:"Begin with 'I'.",tokens:["I","see","your","point,","but","I'd","suggest","a","different","approach."],explain:"Acknowledging an idea first can make disagreement constructive."},
  {id:"a3",level:"advanced",world:"Strategy Tower",scenario:"Express an unreal past outcome.",hint:"Start with 'Had we'.",tokens:["Had","we","tested","earlier,","we","might","have","avoided","the","delay."],explain:"'Had we tested' is inverted third conditional, equivalent to 'If we had tested'."},
  {id:"a4",level:"advanced",world:"Research Lab",scenario:"Express a cautious research finding.",hint:"Start with 'The'.",tokens:["The","evidence","suggests","a","benefit,","although","uncertainty","remains."],explain:"'Suggests' avoids overstating evidence; 'although' qualifies the claim."},
  {id:"a5",level:"advanced",world:"Negotiation Room",scenario:"Make a conditional offer.",hint:"Begin 'Provided'.",tokens:["Provided","we","agree","on","scope,","I","can","deliver","by","Monday."],explain:"'Provided' introduces a condition, like 'if', in a formal register."},
  {id:"a6",level:"advanced",world:"Leadership Bridge",scenario:"Recommend action without blame.",hint:"Start with 'Rather'.",tokens:["Rather","than","assign","blame,","let's","identify","the","process","failure."],explain:"'Rather than' contrasts two approaches and emphasizes forward action."},
  {id:"a7",level:"advanced",world:"Debate Arena",scenario:"Make an argument while acknowledging limits.",hint:"Start with 'While'.",tokens:["While","the","proposal","has","merit,","its","costs","warrant","closer","scrutiny."],explain:"'While' concedes a positive feature before a reasoned reservation."},
  {id:"a8",level:"advanced",world:"Confidence Summit",scenario:"Give a clear next step amid uncertainty.",hint:"Begin with 'If'.",tokens:["If","the","figures","hold,","we","should","proceed","with","a","limited","pilot."],explain:"A conditional recommendation defines a sensible next action without claiming certainty."},
  {id:"a9",level:"advanced",world:"Mentor's Gate",scenario:"Phrase a strong formal recommendation.",hint:"Start with 'I recommend'.",tokens:["I","recommend","that","she","lead","the","next","review."],explain:"The mandative subjunctive uses the base verb 'lead' after 'recommend that'."},
];
const KEY="lingaux_forge_records_v1_";
function shuffle<T>(input:T[]):T[]{const out=[...input];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
function load(key:string):RecordItem[]{try{const x=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(x)?x.slice(-60):[];}catch{return[];}}
function stars(correct:number,total:number){const p=correct/Math.max(1,total);return p>=.95?3:p>=.65?2:p>0?1:0;}
export default function SentenceForge(){
  const {data:auth}=useSession();
  const [level,setLevel]=useState<Level>("beginner");
  const [session,setSession]=useState<Session|null>(null);
  const [result,setResult]=useState<RecordItem|null>(null);
  const [records,setRecords]=useState<RecordItem[]>([]);
  const [cloud,setCloud]=useState<"idle"|"saving"|"saved"|"offline">("idle");
  const [accountStats,setAccountStats]=useState<{xp:number;dailyXp:number;dailyCap:number;recommended:Record<string,string>;byGame:Record<string,{plays:number;accuracy:number}>}|null>(null);
  const key=KEY+encodeURIComponent(auth?.user?.email||"guest");
  useEffect(()=>{setRecords(load(key));setSession(null);setResult(null);setCloud("idle");if(!auth?.user?.email){setAccountStats(null);return;}let active=true;flushPendingGameRounds(auth.user.email).then(()=>fetch("/api/games/result",{cache:"no-store"})).then(r=>r.ok?r.json():null).then(j=>{if(!active||!j?.ok)return;setAccountStats(j);if(j.recommended?.forge)setLevel(j.recommended.forge as Level);}).catch(()=>{});return()=>{active=false;};},[key,auth?.user?.email]);
  useEffect(()=>()=>{if(typeof window!=="undefined"&&"speechSynthesis" in window)window.speechSynthesis.cancel();},[]);
  const start=(l:Level)=>{setLevel(l);setResult(null);setSession({roundId:crypto.randomUUID(),level:l,deck:shuffle(MISSIONS.filter(m=>m.level===l)).slice(0,6),at:0,selection:[],attempts:0,revealed:false,success:false,hintUsed:false,points:0,combo:0,hearts:3,correct:0,feedback:""});};
  const mission=session?.deck[session.at];
  const shuffled=useMemo(()=>mission?shuffle(mission.tokens.map((label,index)=>({label,index}))):[],[mission]);
  const selected=new Set(session?.selection||[]);
  const choose=(id:number)=>{if(!session||session.revealed)return;setSession({...session,selection:[...session.selection,id],feedback:""});};
  const undo=(idx:number)=>{if(!session||session.revealed)return;setSession({...session,selection:session.selection.filter((_,i)=>i!==idx),feedback:""});};
  const check=()=>{
    if(!session||!mission||session.revealed)return;
    if(session.selection.length!==mission.tokens.length){setSession({...session,feedback:"Use all the word tiles before checking."});return;}
    const ok=session.selection.every((n,i)=>mission.tokens[n]===mission.tokens[i]);
    if(ok){if(session.combo>=2)masCelebrate();else masHappy();const score=(session.hintUsed?10:20)+(session.combo>=2?10:0);setSession({...session,revealed:true,success:true,correct:session.correct+1,combo:session.combo+1,points:session.points+score,feedback:"Perfectly built! +" +score+" practice points"});return;}
    if(session.attempts===0){masThink();setSession({...session,attempts:1,selection:[],feedback:"Not quite! Try once more. Think about subject, action, and detail."});return;}
    masThink();setSession({...session,revealed:true,success:false,combo:0,hearts:Math.max(0,session.hearts-1),feedback:"Great effort. Study the corrected sentence and try again next round."});
  };
  const finish=(s:Session)=>{
    const rec:RecordItem={date:new Date().toLocaleDateString("en-CA"),level:s.level,correct:s.correct,total:s.at+1,points:s.points,stars:stars(s.correct,s.at+1)};
    const all=[...records,rec].slice(-60);setRecords(all);try{localStorage.setItem(key,JSON.stringify(all));}catch{}
    setSession(null);setResult(rec);
    if(auth?.user?.email){
      setCloud("saving");
      syncGameRound(auth.user.email,{game:"forge:"+s.level,score:Math.round(s.points),correct:s.correct,total:s.at+1,perfect:s.correct===s.at+1,roundId:s.roundId})
        .then(saved=>{setCloud(saved?"saved":"offline");if(saved)fetch("/api/games/result",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{if(j?.ok)setAccountStats(j);}).catch(()=>{});})
        .catch(()=>setCloud("offline"));
    }else setCloud("idle");
  };
  const next=()=>{if(!session)return;if(session.hearts<=0||session.at>=session.deck.length-1){finish(session);return;}setSession({...session,at:session.at+1,selection:[],attempts:0,revealed:false,success:false,hintUsed:false,feedback:""});};
  const say=(str:string)=>{if(typeof window==="undefined"||!("speechSynthesis" in window))return;const u=new SpeechSynthesisUtterance(str);u.lang="en-US";u.rate=session?.level==="beginner"?.85:1;window.speechSynthesis.cancel();window.speechSynthesis.speak(u);};
  const stats=LEVELS.map(l=>{const r=records.filter(x=>x.level===l.id);return {level:l,best:r.length?Math.max(...r.map(x=>x.stars)):0,runs:r.length};});
  return <div className="min-h-screen bg-[#090b1a] text-white games-premium relative overflow-hidden">
    <div className="pointer-events-none absolute inset-0 games-grid opacity-30"/>
    <div className="pointer-events-none absolute left-0 top-0 h-[500px] w-[500px] bg-fuchsia-500/10 blur-[140px]"/>
    <div className="pointer-events-none absolute right-0 top-32 h-[450px] w-[450px] bg-cyan-500/10 blur-[140px]"/>
    <header className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-6 flex flex-wrap items-center justify-between gap-3">
      <Link href="/games" className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-bold hover:bg-white/10">← Adventure Hub</Link>
      <div className="text-xs uppercase tracking-[.2em] font-black text-cyan-300">LINGAUX / SENTENCE FORGE</div>
      <Link href="/games/arcade" className="text-sm text-white/60 hover:text-white">Skill Arcade ↗</Link>
    </header>
    <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pb-16">
      {!session&&<section className="mt-8 grid overflow-hidden rounded-[32px] border border-violet-400/25 bg-gradient-to-br from-[#2b1655] via-[#14162e] to-[#0c2836] lg:grid-cols-[1fr_.75fr]">
        <div className="p-7 sm:p-10 lg:p-12">
          <span className="rounded-full border border-amber-200/20 bg-amber-200/10 px-3 py-2 text-[11px] font-black tracking-widest text-amber-200">THE WORDSMITH ADVENTURE ✦</span>
          <h1 className="mt-7 text-4xl md:text-[58px] font-black leading-[1] tracking-tight">Turn words into <span className="games-prism-text">power.</span></h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70">Assemble real English sentences, beat the boss challenge, and learn grammar by building it yourself. Every level is a new world to conquer.</p>
          {accountStats&&<div className="mt-4 inline-flex rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-bold text-cyan-100">☁ Synced account: {accountStats.xp} XP · {accountStats.dailyXp}/{accountStats.dailyCap} daily XP · Suggested: {accountStats.recommended?.forge||"beginner"}</div>}
          <div className="mt-7 flex flex-wrap gap-3 text-xs"><span className="rounded-full border border-white/15 bg-white/10 px-3 py-2">🧩 Tap to build</span><span className="rounded-full border border-white/15 bg-white/10 px-3 py-2">💡 Learn why</span><span className="rounded-full border border-white/15 bg-white/10 px-3 py-2">🔊 Hear it spoken</span></div>
        </div>
        <div className="relative min-h-[260px] lg:min-h-[390px]"><div className="absolute inset-0"><MascotScene role="home" tilt={.18} className="w-full h-full"/></div><div className="absolute bottom-5 right-5 rounded-2xl border border-white/20 bg-black/35 px-4 py-3 backdrop-blur-xl text-sm font-bold">⚡ Your next mission is ready</div></div>
      </section>}
      {!session&&!result&&<section className="mt-8">
        <div className="flex items-end justify-between flex-wrap gap-3"><div><div className="text-xs tracking-widest font-black text-fuchsia-300">THREE WORLDS TO EXPLORE</div><h2 className="mt-2 text-2xl font-black">Choose your challenge</h2></div><p className="text-xs text-white/50">6 missions per run · 3 lives · 1 final boss</p></div>
        <div className="mt-5 grid gap-4 lg:grid-cols-3">{stats.map((s,i)=><button key={s.level.id} onClick={()=>start(s.level.id)} className={"group text-left relative overflow-hidden rounded-[26px] border p-6 min-h-[235px] hover:-translate-y-1 transition-transform "+(i===0?"border-emerald-300/25 bg-gradient-to-br from-emerald-500/25 to-[#102c39]":i===1?"border-cyan-300/25 bg-gradient-to-br from-cyan-500/25 to-[#142341]":"border-fuchsia-300/25 bg-gradient-to-br from-fuchsia-500/25 to-[#312043]")}>
          <div className="flex items-center justify-between"><span className={"text-xs font-black tracking-widest "+s.level.accent}>WORLD 0{i+1}</span><span className="text-xl">{i===0?"🌱":i===1?"⚔️":"👑"}</span></div><h3 className="mt-10 text-2xl font-black">{s.level.title}</h3><p className="mt-2 text-sm text-white/65">{s.level.info}</p><div className="mt-5 flex items-center justify-between"><span className="text-xs text-amber-200">{s.runs?"★".repeat(s.best)+" "+s.runs+" attempts":"New adventure"}</span><span className="rounded-xl bg-white px-4 py-2 text-sm font-black text-black group-hover:bg-amber-200">Enter →</span></div>
        </button>)}</div>
        <p className="mt-6 text-center text-xs text-white/45">{auth?.user?.email?"Signed-in rounds sync to your game account. Accuracy is practice feedback, not a proficiency certification.":"Playing as a guest: scores are saved on this device. Sign in for account progress."}</p>
      </section>}
      {session&&mission&&<section className="mx-auto max-w-4xl mt-8">
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div><span className="text-[11px] font-black tracking-widest text-cyan-300">{session.level.toUpperCase()} · {session.at===session.deck.length-1?"FINAL BOSS":"MISSION "+(session.at+1)}</span><h2 className="mt-1 text-2xl font-black">{mission.world}</h2></div>
          <div className="flex gap-2 items-center"><span aria-label={session.hearts+" lives remaining"} className="rounded-full bg-rose-400/10 px-3 py-2 text-sm tracking-widest">{Array.from({length:3},(_,i)=>i<session.hearts?"❤️":"🖤").join(" ")}</span><span className="rounded-full bg-amber-400/10 px-3 py-2 text-xs font-black text-amber-200">⚡ {session.points} pts</span></div>
        </div>
        <div className="mt-5 grid grid-cols-6 gap-2">{session.deck.map((_,i)=><div key={i} className={"h-2 rounded-full transition-colors "+(i<session.at?"bg-emerald-400":i===session.at?"bg-amber-300":"bg-white/10")}/>)}</div>
        <div className="mt-6 overflow-hidden rounded-[30px] border border-white/15 bg-gradient-to-br from-[#1c173a] via-[#151a31] to-[#092d38] p-5 sm:p-8">
          <div className="flex flex-wrap justify-between gap-2"><span className="text-xs font-black tracking-widest text-cyan-300">⚔️ BUILD THE SENTENCE</span><span className="text-xs text-white/55">Combo x{Math.max(1,session.combo+1)}</span></div>
          <div className="mt-4 flex items-start gap-3"><div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-2xl border border-cyan-300/15 bg-black/20 overflow-hidden"><MascotScene role="mini" gems={false} zoom={550} className="w-full h-full"/></div><div><h3 className="mt-1 text-xl sm:text-2xl font-black leading-snug">{mission.scenario}</h3><p className="mt-2 text-xs text-cyan-100/60">Your guide is cheering you on. Try the word tiles in order.</p></div></div>
          <p className="mt-2 text-sm text-white/55">Tap the floating words in the correct order to assemble a natural English sentence.</p>
          <div className="mt-7 rounded-2xl border-2 border-dashed border-cyan-300/25 bg-black/20 p-3 sm:p-5 min-h-[112px]">
            <div className="flex flex-wrap gap-2">{session.selection.length===0?<span className="text-sm text-white/40 py-3">Your sentence will appear here…</span>:session.selection.map((idx,i)=><button key={idx} disabled={session.revealed} onClick={()=>undo(i)} title="Tap to remove" className="rounded-xl border border-cyan-300/40 bg-cyan-400/20 px-3 py-2.5 text-sm font-bold text-white hover:bg-rose-400/20 transition">{mission.tokens[idx]}</button>)}</div>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5" style={{perspective:"650px"}}>{shuffled.map(tile=><button key={tile.index} disabled={selected.has(tile.index)||session.revealed} onClick={()=>choose(tile.index)} className={"games-tile rounded-xl border px-3 py-3 text-sm sm:text-base font-black transition-all "+(selected.has(tile.index)?"opacity-20 border-white/10 bg-black/25": "border-white/25 bg-gradient-to-b from-white/20 to-white/5 hover:border-amber-300/60 hover:bg-amber-300/15 hover:-translate-y-1")} aria-label={"Add "+tile.label}>{tile.label}</button>)}</div>
          {session.feedback&&<div role="status" className={"mt-6 rounded-xl border p-3 text-sm "+(session.success?"border-emerald-400/30 bg-emerald-400/10 text-emerald-100":"border-amber-300/30 bg-amber-300/10 text-amber-100")}>{session.feedback}</div>}
          {session.revealed&&<div className="mt-5 rounded-2xl border border-emerald-400/25 bg-emerald-400/10 p-4">
            <div className="text-xs font-black tracking-widest text-emerald-300">THE RIGHT SENTENCE</div><p className="mt-2 text-lg font-bold">{mission.tokens.join(" ")}</p><p className="mt-2 text-sm text-white/75">{mission.explain}</p><button onClick={()=>say(mission.tokens.join(" "))} className="mt-3 rounded-full border border-white/20 px-4 py-2 text-sm font-bold hover:bg-white/10">🔊 Hear the natural sentence</button>
          </div>}
          <div className="mt-6 flex flex-wrap gap-2">
            {!session.revealed?<><button onClick={()=>setSession({...session,selection:[],feedback:""})} className="rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm font-bold">Reset tiles</button><button onClick={()=>setSession({...session,hintUsed:true})} className="rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm font-bold text-amber-200">💡 Hint {session.hintUsed?"shown":""}</button><button disabled={session.selection.length!==mission.tokens.length} onClick={check} className="ml-auto rounded-xl bg-amber-300 px-6 py-3 text-sm font-black text-black disabled:opacity-35">Check sentence ⚡</button></>:<button onClick={next} className="ml-auto rounded-xl bg-emerald-300 px-6 py-3 text-sm font-black text-[#052921]">{session.hearts===0||session.at===session.deck.length-1?"Finish adventure →":"Next mission →"}</button>}
          </div>
          {!session.revealed&&session.hintUsed&&<p className="mt-3 text-xs text-amber-100/80">Hint: {mission.hint} Hints lower the points for this round.</p>}
        </div>
        <button onClick={()=>{if(typeof window!=="undefined")window.speechSynthesis?.cancel();setSession(null);}} className="mt-5 text-sm text-white/50 hover:text-white">Leave mission (progress in this run will be lost)</button>
      </section>}
      {result&&!session&&<section className="mx-auto mt-8 max-w-2xl rounded-[32px] border border-amber-300/25 bg-gradient-to-br from-[#28213b] to-[#112b38] p-8 text-center">
        <div className="text-5xl games-float">🏆</div><div className="mt-5 text-xs font-black tracking-widest text-amber-200">ADVENTURE COMPLETE</div><h2 className="mt-2 text-3xl font-black">Your words got stronger!</h2><div className="mt-4 text-4xl tracking-widest text-amber-300">{"★".repeat(result.stars)+"☆".repeat(3-result.stars)}</div>
        <p className="mt-3 text-xs text-cyan-200">{cloud==="saving"?"Saving this round to your account…":cloud==="saved"?"✓ Round saved to your account":cloud==="offline"?"Could not sync this round. Local progress remains saved.":auth?.user?.email?"Ready to save to your account":"Guest mode · local progress"}</p>
        <div className="mt-6 grid grid-cols-3 gap-2">{[{label:"Sentences",val:result.correct+"/"+result.total},{label:"Practice points",val:result.points},{label:"World",val:result.level}].map(item=><div key={item.label} className="rounded-xl bg-black/20 px-2 py-4"><div className="font-black text-xl capitalize">{item.val}</div><div className="text-xs text-white/50">{item.label}</div></div>)}</div>
        <p className="mt-5 text-sm text-white/70">Mistakes help your brain build stronger patterns. Return tomorrow, challenge a harder world, or apply one sentence in a real conversation.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3"><button onClick={()=>start(result.level)} className="rounded-xl bg-amber-300 px-5 py-3 text-sm font-black text-black">Replay world ↻</button><button onClick={()=>setResult(null)} className="rounded-xl border border-white/20 px-5 py-3 text-sm font-bold">Explore worlds</button></div>
        <p className="mt-3 text-xs text-white/45">Stars are local practice awards, not official language certification.</p>
      </section>}
    </main>
  </div>;
}
