// ============================================================================
// LINGAUX AI — Google Gemini path (provider-specific quotas; no fixed free-tier guarantee).
// Transcription via the Files API (handles large videos, server-to-server),
// Triple-Scan analysis via structured JSON output. No SDK needed — pure REST.
// Env (Vercel): GEMINI_API_KEY (free at https://aistudio.google.com/apikey),
//              GEMINI_MODEL (optional, default gemini-3.6-flash)
// ============================================================================

const BASE = "https://generativelanguage.googleapis.com";

export function isGeminiConfigured(): boolean {
  return !!(process.env.GEMINI_API_KEY || "").trim();
}

function geminiModel(): string {
  return (process.env.GEMINI_MODEL || "gemini-3.6-flash").trim();
}

async function generateContent(parts: any[], jsonMode: boolean): Promise<any | null> {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  if (!key) return null;
  try {
    const res = await fetch(`${BASE}/v1beta/models/${geminiModel()}:generateContent?key=${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        ...(jsonMode ? { generationConfig: { responseMimeType: "application/json", temperature: 0.4 } } : { generationConfig: { temperature: 0.4 } }),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) {
      console.error("[gemini] generateContent failed:", res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const j = await res.json();
    const text = j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || null;
    return text ? { text } : null;
  } catch (e: any) {
    console.error("[gemini]", e?.message || e);
    return null;
  }
}

// Upload large media (e.g. a 30MB webm) via the resumable Files API → file URI.
export async function geminiUploadFile(buf: Buffer, mimeType: string, displayName: string): Promise<string | null> {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  if (!key) return null;
  try {
    // 1) start a resumable session
    const init = await fetch(`${BASE}/upload/v1beta/files?uploadType=resumable&key=${key}`, {
      method: "POST",
      headers: {
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(buf.length),
        "X-Goog-Upload-Header-Content-Type": mimeType,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ file: { display_name: displayName.slice(0, 40) } }),
      signal: AbortSignal.timeout(20000),
    });
    if (!init.ok) {
      console.error("[gemini upload] start failed:", init.status);
      return null;
    }
    const uploadUrl = init.headers.get("X-Goog-Upload-URL");
    if (!uploadUrl) return null;
    // 2) upload the bytes + finalize
    const up = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        "X-Goog-Upload-Command": "upload, finalize",
        "X-Goog-Upload-Offset": "0",
        "Content-Length": String(buf.length),
      },
      body: new Uint8Array(buf),
      signal: AbortSignal.timeout(60000),
    });
    if (!up.ok) {
      console.error("[gemini upload] bytes failed:", up.status);
      return null;
    }
    const j = await up.json();
    return j?.file?.uri || null;
  } catch (e: any) {
    console.error("[gemini upload]", e?.message || e);
    return null;
  }
}

// Transcribe uploaded media (video/audio) — verbatim transcript.
export async function geminiTranscribeFile(fileUri: string, mimeType: string): Promise<string | null> {
  const out = await generateContent([
    { file_data: { file_uri: fileUri, mime_type: mimeType } },
    { text: "Transcribe this recording verbatim, in English. Output ONLY the transcript text — no labels, no timestamps, no commentary." },
  ], false);
  return out?.text || null;
}

import type { TripleScanResult } from "@/lib/ai";

// Triple-Scan from a real transcript — structured JSON, coerced to TripleScanResult.
// deep=true (Pro): much more detailed analysis — moment-by-moment breakdown,
// where-to-improve per section, and a concrete drill plan inside aiFeedback.
export async function geminiTripleScanText(transcript: string, topic: string, durationSec: number, deep?: boolean): Promise<TripleScanResult | null> {
  const baseAsk = `Score audio (fillers, pace, clarity), video-body (estimate eye contact & gesture habits from the words' delivery cues only — mark low confidence in them), and transcript (structure, vocab, repetition), each 1-10.

Count actual fillers (um, uh, like, you know, basically, actually) from the transcript. paceWpm = word count / (duration/60).`;
  const deepAsk = deep ? `

BE DEEP — this is a Pro user's detailed scan. aiFeedback must be a structured, elaborate breakdown (use \\n\\n line breaks between sections):
"OPENING\\n- <what worked, what didn't, quote their actual first lines>\\n\\nBODY & DELIVERY\\n- <filler moments with approximate positions, pacing pattern, energy>\\n\\nSTRUCTURE\\n- <claim quality, proof per point, closing>\\n\\nWHERE TO IMPROVE (priority order)\\n1. <weakest thing + the exact drill to fix it this week>\\n2. <second>\\n3. <third>\\n\\nDRILL PLAN (10 min/day)\\n- <3 concrete daily drills for their specific weaknesses>\\n\\nKeep every point specific to THIS transcript — quote their words, never generic advice."` : `

aiFeedback must be 2-3 specific, actionable sentences — name exact moments, give the drill.`;

  const prompt = `You are LINGAUX's speaking coach. Analyze this ${Math.round(durationSec)}s impromptu talk on "${topic}".

TRANSCRIPT:
${transcript.slice(0, deep ? 12000 : 8000)}

${baseAsk}${deepAsk}

Return ONLY JSON with exactly these keys:
{"audioScore": number, "videoScore": number, "transcriptScore": number, "overall": number,
"fillerCount": number, "fillerDetails": {"um": number, "ah": number, "like": number},
"paceWpm": number, "pauseCount": number, "eyeContactPct": number,
"structureIssue": [string], "vocabIssues": [string], "strongPoints": [string], "weaknesses": [string],
"aiFeedback": "string"}`;

  const out = await generateContent([{ text: prompt }], true);
  if (!out?.text) return null;
  try {
    const j = JSON.parse(out.text);
    const clamp = (v: any, lo: number, hi: number, dflt: number) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt;
    };
    const audioScore = clamp(j.audioScore, 1, 10, 6);
    // Transcript-only analysis cannot observe eye contact, gesture or posture.
    const transcriptScore = clamp(j.transcriptScore, 1, 10, 6);
    const words = transcript.split(/\s+/).filter(Boolean).length;
    return {
      transcript,
      fillerCount: clamp(j.fillerCount, 0, 500, 0),
      fillerDetails: (j.fillerDetails && typeof j.fillerDetails === "object") ? j.fillerDetails : { um: 0, ah: 0, like: 0 },
      paceWpm: clamp(j.paceWpm, 0, 400, durationSec > 5 ? Math.round(words / (durationSec / 60)) : 0),
      pauseCount: clamp(j.pauseCount, 0, 200, 0),
      audioScore: Number(audioScore.toFixed(1)),
      videoScore: null,
      transcriptScore: Number(transcriptScore.toFixed(1)),
      overall: Number(((audioScore + transcriptScore) / 2).toFixed(1)),
      eyeContactPct: null,
      structureIssue: Array.isArray(j.structureIssue) ? j.structureIssue.map(String).slice(0, 5) : [],
      vocabIssues: Array.isArray(j.vocabIssues) ? j.vocabIssues.map(String).slice(0, 5) : [],
      strongPoints: Array.isArray(j.strongPoints) ? j.strongPoints.map(String).slice(0, 5) : [],
      weaknesses: Array.isArray(j.weaknesses) ? j.weaknesses.map(String).slice(0, 6) : [],
      aiFeedback: (String(j.aiFeedback || "").slice(0, deep ? 3800 : 730) || "Transcript analysis complete.") + "\n\nVideo and eye-contact measurements were not performed; these require actual video frame analysis.",
    };
  } catch (e: any) {
    console.error("[gemini tripleScan] parse failed:", e?.message || e);
    return null;
  }
}
