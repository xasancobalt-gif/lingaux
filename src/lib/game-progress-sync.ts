"use client";
// A small, account-scoped retry queue for game results. An interrupted network
// cannot lose an already-finished round. The server uses roundId for deduplication.
export type GameRoundReport={
  game:string;score:number;correct:number;total:number;perfect:boolean;roundId:string;
};
type Stored={report:GameRoundReport;addedAt:number};
const key=(email:string)=>"lingaux_game_sync_queue_v1_"+encodeURIComponent(email.trim().toLowerCase());
const MAX_PENDING=30;
function load(email:string):Stored[]{
  try{
    const value=JSON.parse(localStorage.getItem(key(email))||"[]");
    if(!Array.isArray(value))return[];
    return value.filter(x=>x?.report?.roundId&&typeof x.addedAt==="number").slice(-MAX_PENDING);
  }catch{return[];}
}
function save(email:string,items:Stored[]){
  try{localStorage.setItem(key(email),JSON.stringify(items.slice(-MAX_PENDING)));}catch{}
}
export async function flushPendingGameRounds(email:string):Promise<{saved:number;pending:number;rejected:string[]}>{
  if(!email)return{saved:0,pending:0,rejected:[]};
  const queue=load(email);
  let saved=0;
  const rejected:string[]=[];
  for(const item of queue){
    try{
      const response=await fetch("/api/games/result",{
        method:"POST",credentials:"same-origin",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify(item.report),
      });
      // 409 duplicate means the server already recorded this round.
      if(response.ok||response.status===409){saved++;save(email,load(email).filter(x=>x.report.roundId!==item.report.roundId));continue;}
      // Permanent invalid/paywalled results should not retry indefinitely.
      if([400,403].includes(response.status)){
        rejected.push(item.report.roundId);
        save(email,load(email).filter(x=>x.report.roundId!==item.report.roundId));
        continue;
      }
      // 401, 503 or unavailable network: preserve queue for next sign-in.
      break;
    }catch{break;}
  }
  return{saved,pending:load(email).length,rejected};
}
export async function syncGameRound(email:string,report:GameRoundReport):Promise<boolean>{
  if(!email)return false;
  const existing=load(email);
  if(!existing.some(x=>x.report.roundId===report.roundId)){
    save(email,[...existing,{report,addedAt:Date.now()}]);
  }
  const result=await flushPendingGameRounds(email);
  return !result.rejected.includes(report.roundId) && !load(email).some(x=>x.report.roundId===report.roundId);
}
