"use client";

import { getAcademySprint } from "@/lib/academy-sprints";

export default function AcademySprintCard({slug,order,total,onRecord}:{
  slug?:string;order:number;total:number;onRecord:(prompt:string)=>void;
}){
  const sprint=getAcademySprint(slug,order,total);
  if(!sprint)return null;
  return <section className="mt-6 rounded-2xl border border-cyan-400/25 bg-gradient-to-br from-cyan-500/10 to-violet-400/5 p-4 md:p-5">
    <div className="text-xs font-black tracking-widest text-cyan-300">REAL-WORLD PRACTICE · APPLIED ASSIGNMENT</div>
    <h3 className="mt-2 text-lg font-black">{sprint.name}</h3>
    <p className="mt-2 text-sm text-white/75">{sprint.scenario}</p>
    <div className="mt-4">
      <h4 className="text-xs font-black uppercase tracking-widest text-white/75">Your speaking brief</h4>
      <p className="mt-1 text-sm text-white/80 leading-relaxed">{sprint.prompt}</p>
    </div>
    <div className="mt-4 grid sm:grid-cols-2 gap-4">
      <div className="rounded-xl border border-white/10 bg-black/20 p-3">
        <h4 className="text-xs font-black text-cyan-200">Try this structure</h4>
        <ol className="mt-2 space-y-2">{sprint.framework.map((step,i)=><li key={step} className="text-xs text-white/75"><span className="mr-2 text-cyan-300 font-bold">{i+1}.</span>{step}</li>)}</ol>
      </div>
      <div className="rounded-xl border border-white/10 bg-black/20 p-3">
        <h4 className="text-xs font-black text-emerald-300">Success criteria</h4>
        <ul className="mt-2 space-y-2">{sprint.criteria.map(item=><li key={item} className="flex gap-2 text-xs text-white/75"><span className="text-emerald-300">□</span>{item}</li>)}</ul>
      </div>
    </div>
    <div className="mt-4 text-sm text-white/75"><span className="font-bold text-amber-200">Reflect:</span> {sprint.reflection}</div>
    <div className="mt-2 text-sm text-white/75"><span className="font-bold text-amber-200">Use it in life:</span> {sprint.transfer}</div>
    <button onClick={()=>onRecord(sprint.prompt)} className="mt-5 w-full rounded-xl bg-white text-black font-black text-sm py-3 hover:bg-cyan-100 transition">Open Studio with this assignment →</button>
    <p className="mt-2 text-xs text-white/45">Record once, review your take, and repeat. The criteria above are a self-check, not an automatically verified score.</p>
  </section>;
}
