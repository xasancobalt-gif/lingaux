export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/2fa";
import { rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const schema=z.object({token:z.string().regex(/^\d{6}$/)});
export async function POST(req:NextRequest){
  const session=await auth();
  if(!session?.user?.email)return NextResponse.json({error:"Unauthorized"},{status:401});
  const user=await prisma.user.findUnique({where:{email:session.user.email.toLowerCase()}});
  if(!user)return NextResponse.json({error:"User not found"},{status:404});
  if(!user.twoFactorEnabled)return NextResponse.json({ok:true,enabled:false});
  if(!rateLimit("2fa-disable:"+user.id,5,15*60*1000))
    return NextResponse.json({error:"Too many attempts. Please try later."},{status:429});
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success||!user.twoFactorSecret||!verifyToken(user.twoFactorSecret,parsed.data.token))
    return NextResponse.json({error:"Valid authenticator code required to disable 2FA."},{status:403});
  await prisma.user.update({
    where:{id:user.id},
    data:{twoFactorEnabled:false,twoFactorSecret:null,sessionVersion:{increment:1}},
  });
  return NextResponse.json({ok:true,enabled:false,signInAgain:true});
}
