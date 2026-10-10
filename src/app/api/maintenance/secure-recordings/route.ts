export const dynamic="force-dynamic";
// Single-purpose audited maintenance endpoint. Remove immediately after use.
// Authenticated using an action-bound HMAC of the Production CRON_SECRET.
import {NextRequest,NextResponse} from "next/server";
import {createHmac,timingSafeEqual} from "crypto";
import {prisma} from "@/lib/prisma";
import {supabaseAdmin,ensureAvatarsBucket,RECORDINGS_BUCKET,signedRecordingUrl} from "@/lib/supabase";

const ACTION="lingaux-recordings-private-once-2026-10-10";
const MIME=["video/webm","video/mp4"];
const MAX=50*1024*1024;
function authorized(req:NextRequest):boolean{
  const key=process.env.CRON_SECRET;
  const supplied=req.headers.get("x-lingaux-maintenance-proof")||"";
  if(!key||key.length<32||!/^[a-f0-9]{64}$/.test(supplied))return false;
  const expected=createHmac("sha256",key).update(ACTION).digest("hex");
  return timingSafeEqual(Buffer.from(supplied,"hex"),Buffer.from(expected,"hex"));
}
export async function POST(req:NextRequest){
  if(!authorized(req))return NextResponse.json({error:"Not authorized."},{status:401});
  if(!supabaseAdmin)return NextResponse.json({error:"Storage integration unavailable."},{status:503});
  try{
    // The legacy implementation stored two PUBLIC avatar images under
    // recordings/avatars. Move copies before locking the sensitive bucket.
    await ensureAvatarsBucket();
    const avatars=await supabaseAdmin.storage.getBucket("avatars");
    if(avatars.error||!avatars.data?.public)throw new Error("PUBLIC_AVATARS_BUCKET_UNAVAILABLE");
    const users=await prisma.user.findMany({
      where:{image:{contains:"/storage/v1/object/public/recordings/avatars/"}},
      select:{id:true,image:true}
    });
    let moved=0;
    for(const user of users){
      if(!user.image)continue;
      const original=new URL(user.image);
      const bucketUrl=new URL(process.env.SUPABASE_URL||"https://invalid.invalid");
      const marker="/storage/v1/object/public/recordings/";
      const pos=original.pathname.indexOf(marker);
      if(original.origin!==bucketUrl.origin||pos<0)throw new Error("AVATAR_REFERENCE_INVALID");
      const source=decodeURIComponent(original.pathname.slice(pos+marker.length));
      if(!/^avatars\/[A-Za-z0-9._/-]+\.png$/i.test(source)||source.includes(".."))throw new Error("AVATAR_PATH_INVALID");
      const download=await supabaseAdmin.storage.from(RECORDINGS_BUCKET).download(source);
      if(download.error||!download.data)throw new Error("AVATAR_SOURCE_UNAVAILABLE");
      const bytes=Buffer.from(await download.data.arrayBuffer());
      if(bytes.length>2*1024*1024)throw new Error("AVATAR_TOO_LARGE");
      const destination="legacy-"+user.id+"-"+source.split("/").pop();
      const upload=await supabaseAdmin.storage.from("avatars").upload(destination,bytes,{contentType:"image/png",upsert:true});
      if(upload.error)throw new Error("AVATAR_UPLOAD_FAILED");
      const {data:publicData}=supabaseAdmin.storage.from("avatars").getPublicUrl(destination);
      if(!publicData?.publicUrl)throw new Error("AVATAR_PUBLIC_URL_MISSING");
      const updated=await prisma.user.updateMany({where:{id:user.id,image:user.image},data:{image:publicData.publicUrl}});
      moved+=updated.count;
    }
    // Use the supported Storage API. Do not mutate storage.* SQL metadata.
    const settings=await supabaseAdmin.storage.updateBucket(RECORDINGS_BUCKET,{
      public:false,fileSizeLimit:MAX,allowedMimeTypes:MIME
    });
    if(settings.error)throw new Error("RECORDING_BUCKET_UPDATE_FAILED");
    const verify=await supabaseAdmin.storage.getBucket(RECORDINGS_BUCKET);
    if(verify.error||!verify.data||verify.data.public)throw new Error("RECORDINGS_PRIVACY_NOT_CONFIRMED");
    const remaining=await prisma.user.count({where:{image:{contains:"/storage/v1/object/public/recordings/avatars/"}}});
    const recent=await prisma.recording.findMany({select:{videoUrl:true},take:10,orderBy:{createdAt:"desc"}});
    let signedOk=0,signedFailed=0;
    for(const item of recent){
      if(!item.videoUrl)continue;
      if(await signedRecordingUrl(item.videoUrl,60))signedOk++;else signedFailed++;
    }
    return NextResponse.json({ok:true,avatarsMigrated:moved,legacyAvatarsRemaining:remaining,
      bucketPrivate:true,bucketFileSizeLimit:verify.data.file_size_limit,
      allowedMimeTypes:verify.data.allowed_mime_types,signedPlaybackChecked:signedOk,signedPlaybackFailed:signedFailed});
  }catch(e){
    console.error("[secure-recordings maintenance]",e instanceof Error?e.message:"unknown");
    return NextResponse.json({ok:false,error:"Remediation failed. Inspect server logs; no files were deleted."},{status:500});
  }
}
