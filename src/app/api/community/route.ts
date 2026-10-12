export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { isAdmin } from "@/lib/admin";
import { rateLimit } from "@/lib/rate-limit";
// Simple profanity + harassment filter (expand with Perspective API)
const BLOCKED = [
  "fuck","shit","bitch","asshole","slut","whore","nude","porn","sex","harass","kill","die",
  // Hinglish
  "chut","bhenchod","madarchod","gaand","lund","randi"
];
function isFlagged(text: string): { flagged: boolean; reason?: string }{
  const low = text.toLowerCase();
  for (const w of BLOCKED) if (low.includes(w)) return { flagged: true, reason: `Contains blocked word: ${w}` };
  return { flagged: false };
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const limit = Math.min(50, parseInt(url.searchParams.get("limit") || "20"));
  // Hide isHidden posts for non-admins; pin/featured first
  const session = await auth().catch(()=>null);
  const email = session?.user?.email?.toLowerCase();
  let isAdminUser = false;
  if(email){
    try{
      const u = await prisma.user.findUnique({ where:{ email }});
      isAdminUser = u?.role==="admin" || isAdmin(email);
    }catch{}
  }
  const where = isAdminUser ? {} : { isHidden: false };
  const posts = await prisma.communityPost.findMany({
    where,
    orderBy: [{ isPinned: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }],
    take: limit,
    include: { user: { select: { id: true, name: true, image: true } }, comments: true },
  });
  return NextResponse.json({ posts });
}

const postSchema = z.object({
  content: z.string().min(3).max(2000),
  videoUrl: z.string().url().optional().or(z.literal("")),
  day: z.number().int().min(1).max(30).optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized — sign in to post" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const body = await req.json();
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid", issues: parsed.error.issues }, { status: 400 });

  if(!rateLimit("community:"+user.id,10,60*60*1000))
    return NextResponse.json({error:"Posting too frequently. Try later.",code:"RATE_LIMIT"},{status:429});
  const { content, videoUrl, day } = parsed.data;

  const check = isFlagged(content);
  if (check.flagged) return NextResponse.json({ error: `Blocked: ${check.reason}. Be kind and constructive.`, code: "MODERATED" }, { status: 422 });

  // NSFW video check placeholder — in prod call Hive AI
  // if (videoUrl) { const nsfw = await hiveCheck(videoUrl); ... }

  // Limit database writes and daily leaderboard XP even if multiple browser
  // tabs post concurrently. Lock the account row while checking the daily cap.
  const now=new Date();
  const dayStart=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));
  try{
    const post=await prisma.$transaction(async tx=>{
      await tx.$queryRawUnsafe('SELECT "id" FROM "User" WHERE "id" = $1 FOR UPDATE',user.id);
      const count=await tx.communityPost.count({where:{userId:user.id,createdAt:{gte:dayStart}}});
      if(count>=10)return null;
      const created=await tx.communityPost.create({
        data:{userId:user.id,content,videoUrl:videoUrl||null,day:day||null},
        include:{user:{select:{id:true,name:true,image:true}}},
      });
      // Only first post of the UTC day receives XP.
      if(count===0)await tx.user.update({where:{id:user.id},data:{xp:{increment:20}}});
      return created;
    });
    if(!post)return NextResponse.json({error:"Daily posting limit reached. Come back tomorrow.",code:"DAILY_LIMIT"},{status:429});
    return NextResponse.json({post},{status:201});
  }catch{
    return NextResponse.json({error:"Unable to save post. Try again later."},{status:503});
  }
}
