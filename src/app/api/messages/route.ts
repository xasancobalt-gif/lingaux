export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { entitlementsFor } from "@/lib/plans";
const BLOCKED = ["fuck","shit","bitch","asshole","slut","whore","nude","porn","sex","harass","chut","bhenchod","madarchod"];
function flagText(t:string){
  const low=t.toLowerCase();
  for(const w of BLOCKED) if(low.includes(w)) return w;
  return null;
}

function participantIds(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((v): v is string => typeof v === "string");
  } catch {}
  return raw.split(",").map(s => s.trim()).filter(Boolean);
}

// GET /api/messages?conversationId=xxx  — list
export async function GET(req: NextRequest){
  const session = await auth();
  if(!session?.user?.email) return NextResponse.json({error:"Unauthorized"},{status:401});
  const cid = new URL(req.url).searchParams.get("conversationId");
  if(!cid) return NextResponse.json({error:"conversationId required"},{status:400});
  const user = await prisma.user.findUnique({where:{email:session.user.email.toLowerCase()}, select:{id:true}});
  if(!user) return NextResponse.json({error:"User not found"},{status:404});
  const conversation = await prisma.conversation.findUnique({where:{id:cid}, select:{participantIds:true}});
  if(!conversation) return NextResponse.json({error:"Conversation not found"},{status:404});
  if(!participantIds(conversation.participantIds).includes(user.id)) {
    return NextResponse.json({error:"Forbidden"},{status:403});
  }
  const messages = await prisma.message.findMany({
    where:{ conversationId: cid },
    orderBy:{ createdAt:"asc" },
    take: 100,
    include:{ sender:{ select:{ id:true, name:true, image:true } } }
  });
  return NextResponse.json({messages});
}

const sendSchema = z.object({
  conversationId: z.string(),
  content: z.string().min(1).max(2000),
});

export async function POST(req: NextRequest){
  const session = await auth();
  if(!session?.user?.email) return NextResponse.json({error:"Unauthorized"},{status:401});
  const user = await prisma.user.findUnique({where:{email:session.user.email.toLowerCase()}});
  if(!user) return NextResponse.json({error:"User not found"},{status:404});
  if(!entitlementsFor(user.plan).peerChat) return NextResponse.json({error:"Pro or higher is required for private chat", code:"PAYWALL"},{status:403});

  const body = await req.json();
  const parsed = sendSchema.safeParse(body);
  if(!parsed.success) return NextResponse.json({error:"Invalid", issues:parsed.error.issues},{status:400});
  const { conversationId, content } = parsed.data;

  const conversation = await prisma.conversation.findUnique({where:{id:conversationId}, select:{participantIds:true}});
  if(!conversation) return NextResponse.json({error:"Conversation not found"},{status:404});
  if(!participantIds(conversation.participantIds).includes(user.id)) {
    return NextResponse.json({error:"Forbidden"},{status:403});
  }

  const blocked = flagText(content);
  if(blocked) return NextResponse.json({error:`Message blocked: contains "${blocked}". Keep it respectful.`, code:"MODERATED"},{status:422});

  const msg = await prisma.message.create({
    data:{ conversationId, senderId: user.id, content },
    include:{ sender:{ select:{ id:true, name:true, image:true } } }
  });
  // Touch conversation updatedAt
  await prisma.conversation.update({where:{id:conversationId}, data:{updatedAt:new Date()}}).catch(()=>{});
  return NextResponse.json({message:msg},{status:201});
}
