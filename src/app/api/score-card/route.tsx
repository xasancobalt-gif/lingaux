export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/score-card?recordingId=... — a branded, shareable PNG score card
// with the user's referral QR embedded. Authenticated + ownership-checked.
// Consumed by the Review tab's share panel and WhatsApp/Instagram shares.

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const recordingId = req.nextUrl.searchParams.get("recordingId") || "";
  if (!recordingId) return NextResponse.json({ error: "recordingId required" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() }, select: { id: true, name: true, referralCode: true } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const recording = await prisma.recording.findUnique({ where: { id: recordingId }, include: { review: true } });
  if (!recording || recording.userId !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!recording.review) return NextResponse.json({ error: "No review yet" }, { status: 404 });

  const review = recording.review;
  const name = (user.name || "LINGAUX speaker").slice(0, 24);
  const link = user.referralCode ? `https://lingaux.online/?ref=${user.referralCode}` : "https://lingaux.online";
  const qrDataUrl = await QRCode.toDataURL(link, { width: 256, margin: 1, color: { dark: "#0A0A0F", light: "#FFFFFF" } });

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(135deg, #0A0A0F 0%, #131024 60%, #0A0A0F 100%)", color: "#fff", padding: "56px", justifyContent: "space-between" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 52, height: 52, borderRadius: 14, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", color: "#000", fontSize: 26, fontWeight: 900 }}>L</div>
            <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: 6 }}>LINGAUX</div>
          </div>
          <div style={{ fontSize: 20, color: "rgba(255,255,255,0.55)", fontWeight: 700, letterSpacing: 2 }}>SPEAKING SCAN</div>
        </div>

        {/* Score */}
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 150, fontWeight: 900, color: "#fbbf24", lineHeight: 1 }}>{review.overallScore ?? "—"}</div>
            <div style={{ fontSize: 28, color: "rgba(255,255,255,0.6)", fontWeight: 700 }}>/ 10 speaking score</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 16, padding: "14px 22px", display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 30, fontWeight: 900 }}>{review.fillerCount ?? 0}</div>
                <div style={{ fontSize: 16, color: "rgba(255,255,255,0.55)" }}>fillers</div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 16, padding: "14px 22px", display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 30, fontWeight: 900 }}>{review.paceWpm ?? "—"}</div>
                <div style={{ fontSize: 16, color: "rgba(255,255,255,0.55)" }}>wpm</div>
              </div>
            </div>
            <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 16, padding: "14px 22px", display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 22, fontWeight: 800, maxWidth: 420 }}>{String(recording.topic).slice(0, 42)}</div>
            </div>
          </div>
        </div>

        {/* Footer: name + CTA + QR */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontSize: 30, fontWeight: 900 }}>{name}</div>
            <div style={{ fontSize: 22, color: "#fbbf24", fontWeight: 700 }}>Can you beat this score?</div>
            <div style={{ fontSize: 20, color: "rgba(255,255,255,0.55)" }}>{link.replace("https://", "")}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrDataUrl} width={150} height={150} style={{ borderRadius: 12 }} />
            <div style={{ fontSize: 14, color: "rgba(255,255,255,0.5)" }}>scan to try free</div>
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1080 }
  );
}
