// LINGAUX account game ledger — capped, replay-resistant and scoped to the authenticated user.
// Browser-reported results are practice indicators, not verified language proficiency.
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { entitlementsFor } from "@/lib/plans";
import { z } from "zod";

export const dynamic = "force-dynamic";
const CLASSICS = ["scramble","match","quiz","hangman","memory","flash","review"] as const;
const FREE_CLASSICS = ["scramble","match","quiz"];
const MODES = ["dialogue","grammar","listening","tone"];
const LEVELS = ["beginner","intermediate","advanced"];
const XP_PER_CORRECT=5, DAILY_CAP=60;
const validGame=(game:string)=>{
  if(CLASSICS.includes(game as typeof CLASSICS[number]))return true;
  const a=game.split(":");
  return (a.length===2&&a[0]==="forge"&&LEVELS.includes(a[1])) ||
    (a.length===3&&a[0]==="arcade"&&MODES.includes(a[1])&&LEVELS.includes(a[2]));
};
const schema=z.object({
  game:z.string().min(1).max(48).refine(validGame),
  score:z.number().int().min(0).max(2000),
  correct:z.number().int().min(0).max(10),
  total:z.number().int().min(1).max(10),
  perfect:z.boolean(),
  roundId:z.string().uuid().optional(),
}).strict().refine(v=>v.correct<=v.total&&v.perfect===(v.correct===v.total));
const error=(message:string,status:number,code?:string)=>
  NextResponse.json({ok:false,error:message,...(code?{code}:{})},{status});
function utcDayStart(){
  const now=new Date();
  return new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));
}
async function currentUser(){
  const session=await auth().catch(()=>null);
  if(!session?.user?.email)return null;
  return prisma.user.findUnique({where:{email:session.user.email.toLowerCase()},select:{id:true,xp:true,level:true,plan:true}});
}
export async function POST(req:NextRequest){
  const user=await currentUser();
  if(!user)return error("Sign in to save your game progress.",401,"AUTH_REQUIRED");
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return error("Invalid game round.",400);
  const v=parsed.data;
  if(CLASSICS.includes(v.game as typeof CLASSICS[number])&&
    entitlementsFor(user.plan).gamesLevel!=="full"&&!FREE_CLASSICS.includes(v.game))
    return error("Plus required for this WordPlay game.",403,"PAYWALL");
  if((v.game.startsWith("forge:")||v.game.startsWith("arcade:"))&&!v.roundId)
    return error("Round identifier required.",400);
  try{
    const award=await prisma.$transaction(async tx=>{
      // PostgreSQL account row lock serializes concurrent XP awards on all devices.
      await tx.$queryRawUnsafe('SELECT "id" FROM "User" WHERE "id" = $1 FOR UPDATE', user.id);
      if(v.roundId){
        const previous=await tx.gamePlay.findUnique({where:{id:v.roundId},select:{id:true}});
        if(previous)return {duplicate:true,xp:0,totalXp:0,level:0,capped:true};
      }
      const today=await tx.gamePlay.aggregate({where:{userId:user.id,createdAt:{gte:utcDayStart()}},_sum:{xp:true}});
      const available=Math.max(0,DAILY_CAP-(today._sum.xp||0));
      const requested=v.correct*XP_PER_CORRECT,xp=Math.min(requested,available);
      await tx.gamePlay.create({data:{
        ...(v.roundId?{id:v.roundId}:{}),userId:user.id,game:v.game,
        correct:v.correct,total:v.total,perfect:v.perfect,xp,
      }});
      const updated=await tx.user.update({where:{id:user.id},data:{xp:{increment:xp}},select:{xp:true}});
      const level=Math.floor(updated.xp/1000)+1;
      await tx.user.update({where:{id:user.id},data:{level}});
      return {duplicate:false,xp,totalXp:updated.xp,level,capped:xp<requested};
    });
    if(award.duplicate)return error("Round already recorded.",409,"DUPLICATE_ROUND");
    return NextResponse.json({ok:true,...award,dailyCap:DAILY_CAP});
  }catch(e:unknown){
    if(e&&typeof e==="object"&&"code" in e&&(e as {code?:string}).code==="P2002")
      return error("Round already recorded.",409,"DUPLICATE_ROUND");
    console.error("[games/result] unable to save", e instanceof Error?e.name:"unknown");
    return error("Could not save progress. Please try again.",503,"PROGRESS_UNAVAILABLE");
  }
}
export async function GET(){
  const user=await currentUser();
  if(!user)return error("Sign in to sync game progress.",401,"AUTH_REQUIRED");
  try{
    const [groups,recent,today]=await Promise.all([
      prisma.gamePlay.groupBy({by:["game"],where:{userId:user.id},_count:{_all:true},_sum:{correct:true,total:true,xp:true}}),
      prisma.gamePlay.findMany({where:{userId:user.id,OR:[{game:{startsWith:"arcade:"}},{game:{startsWith:"forge:"}}]},select:{game:true,correct:true,total:true,createdAt:true},orderBy:{createdAt:"desc"},take:150}),
      prisma.gamePlay.aggregate({where:{userId:user.id,createdAt:{gte:utcDayStart()}},_sum:{xp:true}}),
    ]);
    const byGame:Record<string,{plays:number;correct:number;total:number;xp:number;accuracy:number}>={};
    for(const g of groups){
      const correct=g._sum.correct||0,total=g._sum.total||0;
      byGame[g.game]={plays:g._count._all,correct,total,xp:g._sum.xp||0,accuracy:total?Math.round(correct/total*100):0};
    }
    const recommended:Record<string,string>={};
    for(const mode of ["forge",...MODES]){
      let level=0;
      for(let step=0;step<2;step++){
        const game=mode==="forge"?"forge:"+LEVELS[level]:"arcade:"+mode+":"+LEVELS[level];
        const last3=recent.filter(r=>r.game===game).slice(0,3);
        if(last3.length<3)break;
        const correct=last3.reduce((n,r)=>n+r.correct,0),total=last3.reduce((n,r)=>n+r.total,0);
        if(total&&correct/total>=.8)level++;
        else break;
      }
      recommended[mode]=LEVELS[level];
    }
    return NextResponse.json({
      ok:true,xp:user.xp,level:user.level,dailyXp:today._sum.xp||0,dailyCap:DAILY_CAP,
      byGame,recommended,
      recent:recent.slice(0,50).map(r=>({game:r.game,correct:r.correct,total:r.total,date:r.createdAt.toISOString()})),
    });
  }catch{
    return error("Unable to load game progress.",503,"PROGRESS_UNAVAILABLE");
  }
}
