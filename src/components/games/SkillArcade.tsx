"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { syncGameRound, flushPendingGameRounds } from "@/lib/game-progress-sync";
import MascotScene from "@/components/games/MascotScene";
import { masHappy, masThink } from "@/components/games/store";
import { useSession } from "next-auth/react";

type Mode = "dialogue" | "grammar" | "listening" | "tone";
type Level = "beginner" | "intermediate" | "advanced";
type Question = { mode: Mode; level: Level; situation: string; prompt: string; options: [string,string,string]; answer: number; why: string; say?: string };
type Round = { roundId: string; mode: Mode; level: Level; questions: Question[]; index: number; correct: number; score: number; chosen: number | null; hint: boolean };
type RecordItem = { mode: Mode; level: Level; correct: number; total: number; points: number; date: string };
const MODES: { id:Mode; icon:string; name:string; skill:string; desc:string }[] = [
  { id:"dialogue", icon:"💬", name:"Dialogue Quest", skill:"Conversation", desc:"Choose the response that keeps real conversations moving." },
  { id:"grammar", icon:"🧩", name:"Grammar Rescue", skill:"Sentence accuracy", desc:"Fix natural English mistakes in everyday situations." },
  { id:"listening", icon:"🎧", name:"Listening Detective", skill:"Listening comprehension", desc:"Listen to spoken English and identify what it means." },
  { id:"tone", icon:"🎭", name:"Tone Master", skill:"Social fluency", desc:"Handle disagreements, requests and difficult moments tactfully." },
];
const LEVELS: { id:Level; label:string; xp:number; note:string }[] = [
  {id:"beginner",label:"Beginner",xp:10,note:"Everyday phrases and simple choices"},
  {id:"intermediate",label:"Intermediate",xp:20,note:"Natural responses and work situations"},
  {id:"advanced",label:"Advanced",xp:30,note:"Nuance, diplomacy and inference"},
];

const QUESTIONS: Question[] = [
  {mode:"dialogue",level:"beginner",situation:"A colleague introduces themselves.",prompt:"They say, 'Hi, I'm Maya. Nice to meet you.'",options:["Me too, nice to meet you!","Yes, you are Maya.","I am fine tomorrow."],answer:0,why:"'Nice to meet you, too' acknowledges the introduction naturally."},
  {mode:"dialogue",level:"beginner",situation:"At a coffee shop.",prompt:"The barista asks, 'Anything else?'",options:["It is coffee.","No, thanks. That's all.","Yes, yesterday."],answer:1,why:"'That's all, thanks' is a natural way to finish ordering."},
  {mode:"dialogue",level:"beginner",situation:"Making plans with a friend.",prompt:"Your friend says, 'Are you free this Saturday?'",options:["I am 24 years.","Not sure yet. Can I let you know?","I go free every day ago."],answer:1,why:"It responds to the invitation politely without committing prematurely."},
  {mode:"dialogue",level:"beginner",situation:"Someone helped you.",prompt:"They say, 'You're welcome!'",options:["Thank you again!","Because yes.","Please welcome me."],answer:0,why:"A quick final thanks or smile closes a helpful exchange."},
  {mode:"dialogue",level:"beginner",situation:"You didn't hear a question.",prompt:"What should you say?",options:["You are too fast always.","Could you say that again, please?","Tell same."],answer:1,why:"This is a clear, respectful request for repetition."},
  {mode:"dialogue",level:"intermediate",situation:"You meet a teammate after a long holiday.",prompt:"They say, 'How was your break?'",options:["It was great! I visited family. How about yours?","Normal.","I was break."],answer:0,why:"A detail plus a return question creates a two-way conversation."},
  {mode:"dialogue",level:"intermediate",situation:"A friend invites you out, but you are busy.",prompt:"Respond while keeping the friendship warm.",options:["Not possible. Bye.","I'd love to, but I have plans. Could we do Sunday?","Why you invited me?"],answer:1,why:"A positive response plus an alternative date preserves connection."},
  {mode:"dialogue",level:"intermediate",situation:"You joined a meeting late.",prompt:"Your teammate asks if you caught the decision.",options:["Absolutely, although I missed it.","Sorry, I missed the decision. Could you recap the next step?","You should repeat the entire meeting."],answer:1,why:"Own the gap and ask a focused question instead of pretending."},
  {mode:"dialogue",level:"intermediate",situation:"Networking with a designer.",prompt:"They say, 'I work on accessibility.'",options:["That's interesting. What kind of challenges do you solve?","Good job.","I work."],answer:0,why:"Ask a specific open question to show genuine interest."},
  {mode:"dialogue",level:"intermediate",situation:"You disagree with a travel plan.",prompt:"You want to suggest a quieter place.",options:["Your plan is boring.","What if we tried the lake instead? It might be less crowded.","You must change it."],answer:1,why:"A collaborative suggestion with a reason is easier to accept."},
  {mode:"dialogue",level:"advanced",situation:"A client says the delivery disappointed them.",prompt:"Respond professionally.",options:["We did everything right.","I understand the concern. Here's what went wrong and what we'll do by Friday.","You misunderstood our process."],answer:1,why:"Acknowledge, take responsibility and give a measurable action."},
  {mode:"dialogue",level:"advanced",situation:"An interviewer asks about a career gap.",prompt:"Which answer is strongest?",options:["That's personal; next question.","I used that period to support family and complete an analytics project; it sharpened my priorities.","Nothing happened for months."],answer:1,why:"Give concise context, relevant evidence and a confident transition."},
  {mode:"dialogue",level:"advanced",situation:"Your manager proposes an unrealistic deadline.",prompt:"Challenge it constructively.",options:["That's impossible. Don't ask.","To meet that date, we'd need to reduce scope or add support. Which trade-off works best?","Okay, I will promise anything."],answer:1,why:"Translate disagreement into clear options and trade-offs."},
  {mode:"dialogue",level:"advanced",situation:"You are asked a question you cannot answer.",prompt:"What builds the most trust?",options:["Guess with confidence.","I'm not certain. I'll verify the figures and send the answer this afternoon.","Ignore the question."],answer:1,why:"Calibrated uncertainty plus a specific follow-up is credible."},
  {mode:"dialogue",level:"advanced",situation:"A colleague speaks over you repeatedly.",prompt:"Reclaim your turn respectfully.",options:["You never listen.","I'd like to finish this point, then I'm keen to hear your view.","Stop talking now."],answer:1,why:"Assert a boundary without attacking the person."},

  {mode:"grammar",level:"beginner",situation:"Describing a daily routine.",prompt:"Choose the natural, correct sentence.",options:["She go to work every day.","She goes to work every day.","She going work every day."],answer:1,why:"In the present simple, he/she/it takes -s: she goes."},
  {mode:"grammar",level:"beginner",situation:"Talking about yesterday.",prompt:"Choose the correct sentence.",options:["I watched a movie yesterday.","I watch a movie yesterday.","I watching a movie yesterday."],answer:0,why:"'Yesterday' signals a completed past event, so use 'watched'."},
  {mode:"grammar",level:"beginner",situation:"Ordering food.",prompt:"Which one is correct?",options:["I would like an water.","I would like a water.","I would liking water."],answer:1,why:"Use 'a' before a consonant sound; 'a water' means a serving of water."},
  {mode:"grammar",level:"beginner",situation:"Describing a place.",prompt:"Choose the correct sentence.",options:["There is three chairs.","There are three chairs.","There have three chairs."],answer:1,why:"Plural noun 'chairs' takes 'there are'."},
  {mode:"grammar",level:"beginner",situation:"Describing ability.",prompt:"Which sentence is correct?",options:["I can to swim.","I can swims.","I can swim."],answer:2,why:"Modal verbs like 'can' take the base form: swim."},
  {mode:"grammar",level:"intermediate",situation:"Giving advice.",prompt:"Which sounds natural?",options:["If I were you, I'd ask for feedback.","If I was you, I will asking feedback.","If I am you, I would asked."],answer:0,why:"'If I were you, I'd...' is a conventional hypothetical advice pattern."},
  {mode:"grammar",level:"intermediate",situation:"Describing ongoing work.",prompt:"Pick the accurate present-perfect form.",options:["I've been working on this since Monday.","I am work on this since Monday.","I work from Monday until now."],answer:0,why:"'Have been working' + 'since Monday' links the past start to the present."},
  {mode:"grammar",level:"intermediate",situation:"Discussing a deadline.",prompt:"Choose the correct sentence.",options:["By Friday, we will completed it.","By Friday, we'll have completed it.","By Friday, we completing."],answer:1,why:"Future perfect ('will have completed') shows completion before a future point."},
  {mode:"grammar",level:"intermediate",situation:"Making a polite request.",prompt:"Which is grammatically correct?",options:["Would you mind to review this?","Would you mind reviewing this?","Would you mind review this?"],answer:1,why:"'Would you mind' takes a verb ending in -ing."},
  {mode:"grammar",level:"intermediate",situation:"Reporting what someone said.",prompt:"Choose the accurate sentence.",options:["She told me she was running late.","She said me she is running late.","She told to me she running late."],answer:0,why:"Use 'told me' with an object; reported speech often shifts 'is' to 'was'."},
  {mode:"grammar",level:"advanced",situation:"An update about an unlikely scenario.",prompt:"Which uses a past unreal conditional?",options:["If we had tested earlier, we'd have caught the issue.","If we tested earlier, we'd catch issue yesterday.","If we have tested, we will caught."],answer:0,why:"'If + past perfect' pairs with 'would have + past participle' for past hypotheticals."},
  {mode:"grammar",level:"advanced",situation:"Writing a concise status report.",prompt:"Which is clearest?",options:["The report, which was by us being prepared, has been shared.","We shared the report after verifying the figures.","It was verified the figures while sharing."],answer:1,why:"Active voice with a direct sequence communicates responsibility clearly."},
  {mode:"grammar",level:"advanced",situation:"Describing a suggestion.",prompt:"Which uses a correct formal subjunctive?",options:["I recommend that he attends the briefing.","I recommend that he attend the briefing.","I recommend that he attending the briefing."],answer:1,why:"In formal English after 'recommend that', the base verb 'attend' is used."},
  {mode:"grammar",level:"advanced",situation:"Balancing two contrasting facts.",prompt:"Which is most natural?",options:["Despite of the rain, we went.","Although it was raining, we went ahead.","Although the rain, we went."],answer:1,why:"'Although' introduces a clause; 'despite' takes a noun phrase without 'of'."},
  {mode:"grammar",level:"advanced",situation:"Expressing a nuanced reservation.",prompt:"Which sounds precise?",options:["The proposal is good, however lacks of details.","The proposal is promising; however, it lacks implementation details.","The proposal promising and however detail lack."],answer:1,why:"A semicolon and 'however' connect independent clauses; 'lacks' needs no 'of'."},

  {mode:"listening",level:"beginner",situation:"Listen to a simple invitation.",prompt:"Tap Play, then choose what the speaker means.",say:"Do you want to grab a coffee after work?",options:["They want coffee after work.","They are asking for a work report.","They want to leave work immediately."],answer:0,why:"'Grab a coffee' is a casual way to suggest getting coffee together."},
  {mode:"listening",level:"beginner",situation:"Listen to directions.",prompt:"Tap Play, then choose the correct meaning.",say:"Turn left at the next street.",options:["Go right now.","Turn left at the next street.","Stop at the next light."],answer:1,why:"The instruction is to turn left at the upcoming street."},
  {mode:"listening",level:"beginner",situation:"Listen to a time change.",prompt:"Tap Play, then choose the correct meaning.",say:"The meeting starts at half past nine.",options:["9:15","9:30","10:30"],answer:1,why:"'Half past nine' means 30 minutes after nine."},
  {mode:"listening",level:"beginner",situation:"Listen to a meal preference.",prompt:"Tap Play, then choose the correct meaning.",say:"I'd rather have tea than coffee.",options:["They prefer coffee.","They don't want any drink.","They prefer tea."],answer:2,why:"'Rather ... than' states a preference for the first option."},
  {mode:"listening",level:"beginner",situation:"Listen to a schedule.",prompt:"Tap Play, then choose the correct meaning.",say:"I'm running five minutes late.",options:["They will arrive early.","They expect to be five minutes late.","They are running for exercise."],answer:1,why:"'Running late' is an idiom meaning delayed."},
  {mode:"listening",level:"intermediate",situation:"A coworker gives a subtle warning.",prompt:"Listen and infer what they need.",say:"We might want to double-check those numbers before presenting.",options:["The numbers are definitely correct.","They suggest verifying the figures.","They want to cancel the presentation."],answer:1,why:"'Might want to' is a soft recommendation, not an instruction to cancel."},
  {mode:"listening",level:"intermediate",situation:"A friend changes plans.",prompt:"Listen and identify the outcome.",say:"I can't make it tonight. Could we push it to tomorrow?",options:["Meet tomorrow instead.","Meet earlier tonight.","Cancel forever."],answer:0,why:"'Push it to tomorrow' means postpone until tomorrow."},
  {mode:"listening",level:"intermediate",situation:"A manager discusses priorities.",prompt:"Listen and find the main request.",say:"Let's park the redesign for now and focus on the launch.",options:["Finish the redesign immediately.","Put redesign aside and prioritize launch.","Stop both projects."],answer:1,why:"'Park' means temporarily set aside."},
  {mode:"listening",level:"intermediate",situation:"A friend describes a film.",prompt:"Listen and infer their opinion.",say:"The ending was a bit predictable, but I loved the performances.",options:["They disliked everything.","They liked the acting despite a weak ending.","They didn't watch the film."],answer:1,why:"'But' signals a contrasting positive opinion about the performances."},
  {mode:"listening",level:"intermediate",situation:"A team lead asks for flexibility.",prompt:"Listen for the constraint.",say:"If the client signs off today, we can ship on Thursday.",options:["Thursday shipping depends on approval today.","Shipping already happened.","Approval is not needed."],answer:0,why:"The 'if' clause gives a condition for the Thursday delivery."},
  {mode:"listening",level:"advanced",situation:"A stakeholder is cautiously optimistic.",prompt:"Listen for the implied concern.",say:"I'm cautiously optimistic, provided we resolve the onboarding issues.",options:["They guarantee success.","They expect success only if onboarding improves.","They want to stop the project."],answer:1,why:"'Provided' introduces a condition; 'cautiously' signals uncertainty."},
  {mode:"listening",level:"advanced",situation:"A colleague politely disagrees.",prompt:"Listen for their real position.",say:"I see the logic, though I'm not convinced the timing is right.",options:["They fully endorse the plan.","They question the timing, despite understanding the argument.","They do not understand the logic."],answer:1,why:"The first clause acknowledges the idea; 'though' introduces their reservation."},
  {mode:"listening",level:"advanced",situation:"A client mentions risk.",prompt:"Listen for the implied warning.",say:"We can proceed, but only if the security review doesn't uncover anything material.",options:["Security review is irrelevant.","Proceeding depends on no significant security findings.","The review has already passed."],answer:1,why:"'Material' means important enough to affect the decision."},
  {mode:"listening",level:"advanced",situation:"A manager discusses scope.",prompt:"Listen for the trade-off.",say:"Rather than slip the deadline, I'd prefer we trim the nonessential features.",options:["Delay the deadline.","Reduce optional scope to keep the deadline.","Add every requested feature."],answer:1,why:"'Rather than' contrasts options; 'trim' means reduce."},
  {mode:"listening",level:"advanced",situation:"A teammate voices careful criticism.",prompt:"Listen for the underlying meaning.",say:"The presentation landed well overall, although the recommendation could have been more decisive.",options:["The recommendation needed stronger conviction.","The whole talk failed.","The talk was perfect."],answer:0,why:"A positive framing is followed by specific criticism about clarity or decisiveness."},

  {mode:"tone",level:"beginner",situation:"Someone made a small mistake.",prompt:"Which response is kind and clear?",options:["You're always wrong.","No worries. Let's fix it together.","That's stupid."],answer:1,why:"Focuses on fixing the problem without shaming the person."},
  {mode:"tone",level:"beginner",situation:"You need a favor.",prompt:"Which request is polite?",options:["Give it to me now.","Could you help me with this, please?","You have to help."],answer:1,why:"'Could you' and 'please' soften a request."},
  {mode:"tone",level:"beginner",situation:"You want to end a conversation.",prompt:"Which is appropriate?",options:["I'm leaving. Stop.","It was lovely talking. I need to go, but let's catch up soon.","You speak too much."],answer:1,why:"Express appreciation, then give a short reason and a friendly closing."},
  {mode:"tone",level:"beginner",situation:"You need clarification.",prompt:"Which sounds respectful?",options:["Explain properly.","Sorry, could you clarify what you mean?","That doesn't make sense."],answer:1,why:"Requests clarification without blaming the speaker."},
  {mode:"tone",level:"beginner",situation:"You disagree with a suggestion.",prompt:"Which is more considerate?",options:["I see your point. Could we also consider another option?","You're wrong.","That's a terrible idea."],answer:0,why:"Acknowledge the suggestion before offering an alternative."},
  {mode:"tone",level:"intermediate",situation:"You need an urgent update from a teammate.",prompt:"Choose the clearest professional message.",options:["Update me ASAP!!!","Could you share your progress by 3 PM? It will help us finalize the report.","Why are you always late?"],answer:1,why:"A concrete deadline and reason are direct without sounding accusatory."},
  {mode:"tone",level:"intermediate",situation:"A colleague's idea has a flaw.",prompt:"How can you challenge it constructively?",options:["There's a potential risk here. How could we address it?","This is a bad plan.","You didn't think enough."],answer:0,why:"Focus on the risk and invite problem-solving."},
  {mode:"tone",level:"intermediate",situation:"You receive criticism.",prompt:"Which response shows coachability?",options:["You're probably biased.","Thanks for pointing that out. Could you share an example?","Whatever."],answer:1,why:"A specific example turns general criticism into actionable feedback."},
  {mode:"tone",level:"intermediate",situation:"You are not available for extra work.",prompt:"Set a boundary respectfully.",options:["Do it yourself.","I can't take that on today without delaying the report. Can we reprioritize?","Fine, I'll do everything."],answer:1,why:"State the constraint and offer a workable decision."},
  {mode:"tone",level:"intermediate",situation:"You want to follow up on an unanswered email.",prompt:"Which is professional?",options:["Why haven't you replied?","Following up on my note below. Is Thursday still realistic for a response?","ANSWER ME."],answer:1,why:"A neutral reminder with a specific timeline is clear and courteous."},
  {mode:"tone",level:"advanced",situation:"A senior stakeholder challenges you publicly.",prompt:"Respond with composure and precision.",options:["That's not fair at all.","That's a fair concern. Our evidence supports the forecast, though the main uncertainty is demand. Here's how we're checking it.","You're misinformed."],answer:1,why:"Acknowledge, state evidence, disclose uncertainty and offer a plan."},
  {mode:"tone",level:"advanced",situation:"Two teammates are in conflict.",prompt:"Which response helps de-escalate?",options:["One of you has to be wrong.","Let's separate the underlying concerns and agree on the criteria for a decision.","Both of you are overreacting."],answer:1,why:"Reframes the conflict around issues and shared criteria."},
  {mode:"tone",level:"advanced",situation:"You need to challenge a vague promise.",prompt:"Be firm without sounding hostile.",options:["That sounds unrealistic.","What milestones would give us confidence that this timeline is achievable?","I don't trust you."],answer:1,why:"Requests verifiable evidence instead of attacking credibility."},
  {mode:"tone",level:"advanced",situation:"A client requests unpaid additional scope.",prompt:"Which response protects the relationship and your time?",options:["Absolutely, anything for free.","We can support that addition. I'll outline the timeline and cost impact for your approval.","Stop asking."],answer:1,why:"Treat the request respectfully while explicitly negotiating scope and cost."},
  {mode:"tone",level:"advanced",situation:"You made a mistake affecting others.",prompt:"Which apology is accountable?",options:["Mistakes happen; move on.","I missed the deadline, and I understand the impact. I've updated the schedule and will send daily progress until we're back on track.","I'm sorry you feel that way."],answer:1,why:"Own the mistake, acknowledge consequences and explain remediation."},
];

const STORAGE_PREFIX = "lingaux_skill_arcade_v1_";
const today = () => new Date().toLocaleDateString("en-CA");
function loadRecords(key:string):RecordItem[] {try { const raw=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(raw)?raw.filter(x=>x&&typeof x==="object").slice(-300):[];}catch{return [];}}

export default function SkillArcade(){
  const { data:session }=useSession();
  const storageKey = STORAGE_PREFIX + encodeURIComponent(session?.user?.email || "guest");
  const [records,setRecords]=useState<RecordItem[]>([]);
  const [level,setLevel]=useState<Level>("beginner");
  const [round,setRound]=useState<Round|null>(null);
  const [summary,setSummary]=useState<RecordItem|null>(null);
  const [speechAvailable,setSpeechAvailable]=useState(true);
  const [loaded,setLoaded]=useState(false);
  const [cloud,setCloud]=useState<"idle"|"saving"|"saved"|"offline">("idle");
  const [accountStats,setAccountStats]=useState<{xp:number;dailyXp:number;dailyCap:number;recommended:Record<string,string>;byGame:Record<string,{plays:number;accuracy:number}>}|null>(null);
  useEffect(()=>{setRecords(loadRecords(storageKey));setRound(null);setSummary(null);setLoaded(true);setSpeechAvailable(typeof window!=="undefined"&&"speechSynthesis" in window);setCloud("idle");if(!session?.user?.email){setAccountStats(null);return;}let active=true;flushPendingGameRounds(session.user.email).then(()=>fetch("/api/games/result",{cache:"no-store"})).then(r=>r.ok?r.json():null).then(j=>{if(active&&j?.ok)setAccountStats(j);}).catch(()=>{});return()=>{active=false;};},[storageKey,session?.user?.email]);
  useEffect(()=>()=>{if(typeof window!=="undefined"&&"speechSynthesis" in window)window.speechSynthesis.cancel();},[]);
  const chosenMode = round ? MODES.find(x=>x.id===round.mode) : null;
  const current = round?.questions[round.index];
  const finished = useMemo(()=>records.filter(r=>r.date===today()),[records]);
  const practiced = new Set(finished.map(r=>r.mode)).size;
  const scoreToday = finished.reduce((sum,x)=>sum+x.points,0);
  const practiceDays=new Set(records.map(x=>x.date)).size;
  const start=(mode:Mode)=>{const qs=QUESTIONS.filter(q=>q.mode===mode&&q.level===level).sort(()=>Math.random()-.5).map(q=>{const choices=q.options.map((label,index)=>({label,index})).sort(()=>Math.random()-.5);return {...q,options:choices.map(c=>c.label) as [string,string,string],answer:choices.findIndex(c=>c.index===q.answer)};});if(typeof window!=="undefined"&&"speechSynthesis" in window)window.speechSynthesis.cancel();setRound({roundId:crypto.randomUUID(),mode,level,questions:qs,index:0,correct:0,score:0,chosen:null,hint:false});setSummary(null);};
  const answer=(index:number)=>{if(!round||round.chosen!==null)return;const q=round.questions[round.index];const ok=q.answer===index;if(ok)masHappy();else masThink();const points=ok?(LEVELS.find(l=>l.id===round.level)?.xp||10)*(round.hint?0.5:1):0;setRound({...round,chosen:index,correct:round.correct+(ok?1:0),score:round.score+points});};
  const next=()=>{if(!round)return;if(round.index+1<round.questions.length){setRound({...round,index:round.index+1,chosen:null,hint:false});return;}const result:RecordItem={mode:round.mode,level:round.level,correct:round.correct,total:round.questions.length,points:round.score,date:today()};const updated=[...records,result].slice(-300);setRecords(updated);try{localStorage.setItem(storageKey,JSON.stringify(updated));}catch{}setRound(null);setSummary(result);
    if(session?.user?.email){setCloud("saving");syncGameRound(session.user.email,{game:"arcade:"+round.mode+":"+round.level,score:Math.round(round.score),correct:round.correct,total:round.questions.length,perfect:round.correct===round.questions.length,roundId:round.roundId}).then(saved=>{setCloud(saved?"saved":"offline");if(saved)fetch("/api/games/result",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{if(j?.ok)setAccountStats(j);}).catch(()=>{});}).catch(()=>setCloud("offline"));}else setCloud("idle");};
  const listen=()=>{if(!current||!speechAvailable)return;const utter=new SpeechSynthesisUtterance(current.say||current.prompt);utter.lang="en-US";utter.rate=level==="beginner"?0.85:level==="advanced"?1.05:0.95;window.speechSynthesis.cancel();window.speechSynthesis.speak(utter);};
  const bestFor=(mode:Mode)=>{const entries=records.filter(r=>r.mode===mode&&r.level===level);if(!entries.length)return null;return Math.max(...entries.map(x=>Math.round(100*x.correct/Math.max(1,x.total))));};
  const pct=round?Math.round(100*(round.index+1)/round.questions.length):0;
  return <div className="min-h-screen games-premium text-white px-4 pb-20 relative overflow-hidden"><div className="absolute pointer-events-none inset-0 games-grid opacity-20"/><div className="absolute pointer-events-none -top-40 -left-40 h-[550px] w-[550px] bg-cyan-500/10 blur-[140px]"/>
    <header className="relative mx-auto max-w-6xl pt-6 flex flex-wrap items-center justify-between gap-3">
      <Link href="/games" className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/75 hover:bg-white/10">← Adventure Hub</Link>
      <div className="text-sm font-black tracking-widest text-cyan-300">LINGAUX / SKILL ARCADE</div>
      <Link href="/" className="text-xs text-white/60 hover:text-white">LINGAUX dashboard ↗</Link>
    </header>
    <main className="relative mx-auto max-w-6xl mt-8">
      {!round&&<section className="relative overflow-hidden rounded-[32px] border border-cyan-400/25 bg-gradient-to-br from-[#103b54] via-[#24183f] to-[#11152d] grid lg:grid-cols-[1.1fr_.9fr]">
        <div className="p-6 sm:p-8 lg:p-10 relative z-10 flex flex-col justify-center">
          <div className="text-xs font-black tracking-[.2em] text-cyan-300">QUEST CENTRAL · FOUR PATHS</div>
          <h1 className="mt-4 text-4xl sm:text-[54px] font-black leading-[1.05] tracking-tight">Choose wisely.<br/><span className="games-prism-text">Speak brilliantly.</span></h1>
          <p className="mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-white/70">From tricky conversations to listening mysteries, every adventure rewards thinking and teaches an English skill you can use in real life.</p>
          {accountStats&&<div className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-xs text-cyan-200">☁ Account sync active · {accountStats.xp} XP · {accountStats.dailyXp}/{accountStats.dailyCap} XP today</div>}
          <div className="mt-6 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3"><div className="text-2xl font-black">{practiced}/4</div><div className="mt-1 text-xs text-white/50">Skills today</div></div>
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3"><div className="text-2xl font-black text-amber-300">{scoreToday}</div><div className="mt-1 text-xs text-white/50">Practice points</div></div>
            <div className="rounded-2xl border border-white/10 bg-black/25 p-3"><div className="text-2xl font-black text-cyan-300">{practiceDays}</div><div className="mt-1 text-xs text-white/50">Days practiced</div></div>
          </div>
        </div>
        <div className="relative min-h-[240px] lg:min-h-[400px]">
          <div className="pointer-events-none absolute inset-8 rounded-full bg-violet-500/20 blur-[65px]"/>
          <MascotScene role="home" tilt={.16} className="absolute inset-0 w-full h-full"/>
          <div className="absolute bottom-5 left-5 rounded-2xl border border-white/15 bg-[#1a1732]/70 px-4 py-3 backdrop-blur-xl text-xs font-black text-cyan-200">Your 3D adventure guide ✦</div>
        </div>
      </section>}
      {!round&&<div className="mt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><div className="text-[11px] font-black tracking-widest text-fuchsia-300">ADVENTURE DIFFICULTY</div><h2 className="mt-1 font-black text-2xl">Choose your challenge level</h2><p className="text-sm text-white/55">From basic confidence to advanced conversation nuance.</p></div>
          <div className="flex rounded-full border border-white/15 p-1 gap-1 bg-white/[.04]">{LEVELS.map(l=><button key={l.id} onClick={()=>setLevel(l.id)} className={"rounded-full px-3 py-2 text-xs font-bold transition "+(level===l.id?"bg-white text-black":"text-white/65 hover:bg-white/10")}>{l.label}</button>)}</div>
        </div>
        <p className="mt-2 text-xs text-white/50">{LEVELS.find(x=>x.id===level)?.note}</p>
      </div>}
      {!round&&!summary&&<div className="mt-5 grid md:grid-cols-2 gap-4">
        {MODES.map(m=><article key={m.id} className={"group relative overflow-hidden rounded-[28px] border p-6 min-h-[260px] flex flex-col transition-all hover:-translate-y-1 "+(m.id==="dialogue"?"border-fuchsia-400/25 bg-gradient-to-br from-fuchsia-500/20 to-[#1e173b]":m.id==="grammar"?"border-amber-400/25 bg-gradient-to-br from-amber-500/20 to-[#29203a]":m.id==="listening"?"border-cyan-400/25 bg-gradient-to-br from-cyan-500/20 to-[#112f41]":"border-emerald-400/25 bg-gradient-to-br from-emerald-500/20 to-[#132e31]")}>
          <div className="flex justify-between items-start"><div className="text-5xl games-float" aria-hidden="true">{m.icon}</div><span className="text-xs rounded-full border border-cyan-400/20 px-2 py-1 text-cyan-300">{m.skill}</span></div>
          <h3 className="mt-6 text-2xl font-black">{m.name}</h3><p className="mt-2 text-sm text-white/60 flex-1">{m.desc}</p>
          <div className="mt-4 flex justify-between text-xs text-white/50"><span>5 challenges • explanations included</span><span>{accountStats?.byGame?.["arcade:"+m.id+":"+level] ? "Account: "+accountStats.byGame["arcade:"+m.id+":"+level].accuracy+"%" : bestFor(m.id)!==null?"Best "+bestFor(m.id)+"%":"Not played yet"}</span></div>
          <div className="mt-2 text-xs text-cyan-200">Recommended: {accountStats?.recommended?.[m.id]||"Beginner"}</div><button onClick={()=>start(m.id)} className="mt-5 w-full rounded-xl bg-white text-black font-black py-3 hover:bg-cyan-100 transition">Play {m.name} →</button>
        </article>)}
      </div>}
      {summary&&!round&&<section className="mt-6 max-w-2xl mx-auto rounded-[30px] border border-emerald-400/20 bg-gradient-to-br from-emerald-500/15 via-[#181f36] to-[#252040] p-8 text-center">
        <div className="text-5xl">🏆</div><h2 className="mt-2 text-2xl font-black">Round completed!</h2>
        <p className="mt-2 text-white/65">You answered {summary.correct} of {summary.total} correctly and earned {summary.points} local practice points.</p>
        <p className="text-xs text-white/50 mt-2">Use what you learned in a real conversation or a Studio recording today.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3"><button onClick={()=>start(summary.mode)} className="bg-white text-black rounded-full px-6 py-3 font-bold">Practice again</button><button onClick={()=>setSummary(null)} className="border border-white/20 rounded-full px-6 py-3">Explore games</button></div>
      </section>}
      {round&&current&&<section className="mt-6 max-w-3xl mx-auto rounded-[30px] border border-cyan-400/25 bg-gradient-to-br from-[#221c41] via-[#171b33] to-[#102e3c] p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-sm font-bold text-cyan-300">{chosenMode?.icon} {chosenMode?.name} · {round.level}</div><div className="text-sm text-white/65">Question {round.index+1}/{round.questions.length}</div></div>
        <div className="mt-4 h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all" style={{width:pct+"%"}} /></div>
        <div className="mt-6 text-xs uppercase tracking-widest text-amber-300">{current.situation}</div>
        <div className="mt-3 flex items-start gap-3"><div className="w-[78px] h-[78px] shrink-0 rounded-2xl border border-cyan-300/20 overflow-hidden bg-black/20"><MascotScene role="mini" gems={false} className="w-full h-full"/></div><div className="min-w-0 flex-1"><h2 className="mt-2 text-xl md:text-2xl font-bold leading-snug">{current.prompt}</h2><p className="mt-2 text-xs text-cyan-100/55">Choose thoughtfully. Your guide reacts to your answer.</p></div></div>
        {round.mode==="listening"&&<div className="mt-5"><button onClick={listen} disabled={!speechAvailable} className="rounded-full bg-cyan-400 text-black px-5 py-3 font-bold disabled:opacity-50">🔊 Play spoken English</button><p className="mt-2 text-xs text-white/50">{speechAvailable?"Listen as many times as you need.": "Audio playback is unavailable in this browser."}</p></div>}
        {round.mode!=="listening"&&<button onClick={listen} disabled={!speechAvailable} className="mt-4 text-xs text-cyan-300 hover:underline disabled:opacity-40">🔊 Listen to the prompt</button>}
        <div className="mt-7 space-y-3">{current.options.map((option,i)=>{const selected=round.chosen===i;const revealed=round.chosen!==null;const right=revealed&&i===current.answer;return <button key={i} disabled={revealed} onClick={()=>answer(i)} className={"w-full min-h-14 rounded-2xl border px-4 py-3 text-left text-sm transition "+(right?"border-emerald-400/70 bg-emerald-400/15 text-emerald-100":selected?"border-rose-400/70 bg-rose-500/15 text-rose-100":"border-white/15 bg-black/20 hover:bg-white/10 disabled:opacity-70")}><span className="mr-3 font-black text-white/50">{String.fromCharCode(65+i)}</span>{option}{right?" ✓":selected?" ✕":""}</button>})}</div>
        {round.chosen===null&&<button onClick={()=>setRound({...round,hint:true})} className="mt-4 text-xs text-amber-300 hover:underline">💡 {round.hint?"Hint: "+current.why.slice(0,Math.min(45,current.why.length))+"…":"Need a hint? (half points if correct)"}</button>}
        {round.chosen!==null&&<div aria-live="polite" className="mt-5 rounded-2xl bg-cyan-500/10 border border-cyan-400/20 p-4">
          <div className="font-black text-sm">{round.chosen===current.answer?"✅ That's right!":"💡 Learn from this one"}</div>
          <p className="mt-2 text-sm leading-relaxed text-white/80">{current.why}</p>
          {current.say&&<p className="mt-2 text-xs text-white/60">You heard: “{current.say}”</p>}
          <button onClick={next} className="mt-4 bg-white text-black w-full rounded-xl py-3 font-bold">{round.index+1<round.questions.length?"Next challenge →":"Finish round →"}</button>
        </div>}
        <p className="mt-4 text-center text-xs text-white/50">Score: {round.score} practice points · Correct: {round.correct}</p>
        <button onClick={()=>{window.speechSynthesis?.cancel();setRound(null);}} className="mt-3 w-full text-xs text-white/50 hover:text-white">Leave round</button>
      </section>}
      <p className="mx-auto max-w-3xl mt-8 text-center text-xs text-white/45">{loaded?(session?.user?.email?"Signed-in rounds are saved to your account. Local history is kept as a backup. Scores represent practice, not certified language proficiency.":"Guest history is saved in this browser. Sign in to sync future rounds across devices."):"Loading your local progress…"}</p>
    </main>
  </div>;
}
