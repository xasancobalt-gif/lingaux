export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { isAdmin as isAdminEmail } from "@/lib/admin";
import { z } from "zod";
import { rateLimit, clientIp } from "@/lib/rate-limit";
// GET /api/tickets — user sees own, admin sees all
export async function GET() {
  const session = await auth().catch(()=>null);
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const email = session.user.email.toLowerCase();
  const isAdmin = isAdminEmail(email);
  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  if (isAdmin || user.role==="admin") {
    const tickets = await prisma.ticket.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { user: { select: { email: true, name: true } } } });
    return NextResponse.json({ tickets, isAdmin: true });
  }
  const tickets = await prisma.ticket.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ tickets, isAdmin: false });
}

// POST /api/tickets — create manually
const ticketSchema=z.object({
  email:z.string().email().max(254).optional(),
  subject:z.string().max(120).optional(),
  message:z.string().min(3).max(3000),
  via:z.enum(["chatbot","contact","support"]).optional(),
}).strict();
export async function POST(req:NextRequest){
  const session=await auth().catch(()=>null);
  const parsed=ticketSchema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:"Invalid ticket information."},{status:400});
  const email=session?.user?.email?.toLowerCase()||parsed.data.email?.trim().toLowerCase();
  if(!email)return NextResponse.json({error:"Email required."},{status:400});
  if(!rateLimit("ticket:ip:"+clientIp(req),5,60*60*1000))
    return NextResponse.json({error:"Too many support requests. Please try later.",code:"RATE_LIMIT"},{status:429});
  const count=await prisma.ticket.count({where:{email,createdAt:{gte:new Date(Date.now()-24*60*60*1000)}}});
  if(count>=3)return NextResponse.json({error:"Daily support request limit reached. Please email support if urgent.",code:"TICKET_LIMIT"},{status:429});
  const user=session?.user?.email
    ? await prisma.user.findUnique({where:{email:session.user.email.toLowerCase()},select:{id:true}})
    : null;
  const ticket=await prisma.ticket.create({data:{
    userId:user?.id||null,email,subject:parsed.data.subject||"Support",
    message:parsed.data.message,via:parsed.data.via||"support",
  }});
  // Don't return private DB fields to a caller providing an unverified address.
  return NextResponse.json({ok:true,ticketId:ticket.id},{status:201});
}

// PATCH /api/tickets — admin reply/close
export async function PATCH(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = await req.json();
  const { ticketId, status } = body as { ticketId: string; status: string };
  if (!ticketId || !status) return NextResponse.json({ error: "ticketId + status required" }, { status: 400 });
  const ticket = await prisma.ticket.update({ where: { id: ticketId }, data: { status } });
  return NextResponse.json({ ticket });
}
