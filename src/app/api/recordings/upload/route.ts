export const dynamic="force-dynamic";
import {NextRequest,NextResponse} from "next/server";
import crypto from "crypto";
import {auth} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {supabaseAdmin,ensureRecordingsBucket,signedRecordingUrl,RECORDINGS_BUCKET} from "@/lib/supabase";
import {rateLimit} from "@/lib/rate-limit";

// Legacy small-file fallback. The standard video workflow uses signed upload
// URLs for up to 50 MB; Vercel's request-body limit is lower than that.
const MAX_LEGACY_SIZE=4*1024*1024;
export async function POST(req:NextRequest){
  const session=await auth();
  if(!session?.user?.email)return NextResponse.json({error:"Unauthorized"},{status:401});
  const user=await prisma.user.findUnique({
    where:{email:session.user.email.toLowerCase()},select:{id:true}
  });
  if(!user)return NextResponse.json({error:"User not found"},{status:404});
  if(!supabaseAdmin)return NextResponse.json({error:"Storage unavailable; try again later."},{status:503});
  if(!rateLimit("legacy-upload:"+user.id,6,60*60*1000))
    return NextResponse.json({error:"Too many uploads. Try again later."},{status:429});
  const sizeHeader=Number(req.headers.get("content-length")||0);
  if(sizeHeader>MAX_LEGACY_SIZE+16000)
    return NextResponse.json({error:"File too large for this upload route. Use Studio direct upload.",code:"FILE_TOO_LARGE"},{status:413});
  if(!(req.headers.get("content-type")||"").startsWith("multipart/form-data"))
    return NextResponse.json({error:"Multipart upload required."},{status:400});
  try{
    const form=await req.formData();
    const file=form.get("file");
    if(!(file instanceof File)||file.size<1||file.size>MAX_LEGACY_SIZE||
      !["video/webm","video/mp4"].includes(file.type))
      return NextResponse.json({error:"Upload a valid WebM or MP4 video under 4 MB."},{status:400});
    const topic=String(form.get("topic")||"Untitled").trim().slice(0,300);
    const duration=Number(form.get("duration")||0);
    if(topic.length<3||!Number.isFinite(duration)||duration<5||duration>600)
      return NextResponse.json({error:"Invalid recording topic or duration."},{status:400});
    // This endpoint must not bypass recording limits by hammering uploads.
    const since=new Date(Date.now()-24*60*60*1000);
    const recent=await prisma.recording.count({where:{userId:user.id,createdAt:{gte:since}}});
    if(recent>=10)return NextResponse.json({error:"Daily recording limit reached."},{status:429});
    await ensureRecordingsBucket();
    const ext=file.type==="video/mp4"?"mp4":"webm";
    const path=`videos/${user.id}/${crypto.randomUUID()}.${ext}`;
    const {error:uploadError}=await supabaseAdmin.storage.from(RECORDINGS_BUCKET).upload(
      path,Buffer.from(await file.arrayBuffer()),{contentType:file.type,upsert:false}
    );
    if(uploadError)throw new Error("STORAGE_UPLOAD_FAILED");
    const now=new Date();
    const reviewUnlockAt=new Date(now.getTime()+24*60*60*1000);
    const recording=await prisma.recording.create({
      data:{userId:user.id,topic,duration,videoUrl:path,status:"locked",recordedAt:now,reviewUnlockAt}
    });
    try{
      const {awardReferralMilestone}=await import("@/lib/referral");
      await awardReferralMilestone(user.id,"first_recording");
    }catch{}
    const playback=await signedRecordingUrl(path);
    return NextResponse.json({
      recording:{...recording,videoUrl:playback},videoUrl:playback,
      unlockAt:reviewUnlockAt,storedIn:"supabase"
    },{status:201});
  }catch(e){
    console.error("[legacy recording upload]",e instanceof Error?e.message:"unknown");
    return NextResponse.json({error:"Video upload failed. Please retry."},{status:500});
  }
}
