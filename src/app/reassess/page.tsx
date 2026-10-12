"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { captureProductEvent } from "@/lib/analytics";

type Reveal = {
  priority: { key: string; label: string; drill: string };
  reassessmentTarget: string;
  successCriteria: string[];
};

type ApiShape = {
  ready: boolean;
  stage: string;
  track?: string;
  reveal?: Reveal;
  message?: string;
  error?: string;
};

const PROMPT_BY_TRACK: Record<string, string> = {
  career: "Answer: Why should we hire you? Lead with one clear claim, support it with one proof point, then close in one sentence.",
  social: "Tell a 60-second story about a moment that changed your mind. Set the scene fast, show the turning point, and land one clear ending.",
  creator: "Explain one useful idea from your niche in 60 seconds. Use one hook, one example, and one takeaway.",
  leadership: "Give a difficult project update in 60 seconds. State reality early, explain the next step, and finish with what you need from the team.",
};

export default function ReassessmentPage() {
  const { status } = useSession();
  const [data, setData] = useState<ApiShape | null>(null);
  const [loading, setLoading] = useState(true);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [scanState, setScanState] = useState<"complete" | "pending" | "failed" | "idle">("idle");
  const [scanDetail, setScanDetail] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptRef = useRef("");
  const speechRef = useRef<any>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/coaching-reveal", { cache: "no-store" })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || "Could not load reassessment target");
        return body;
      })
      .then((body) => !cancelled && setData(body))
      .catch((e) => !cancelled && setData({ ready: false, stage: "error", error: e.message }))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [status]);

  useEffect(() => {
    if (stream && videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  useEffect(() => () => {
    stream?.getTracks().forEach((t) => t.stop());
    if (timerRef.current) clearInterval(timerRef.current);
    try { speechRef.current?.stop?.(); } catch {}
  }, [stream]);

  const prepare = async () => {
    setMessage(null);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720, facingMode: "user" }, audio: true });
      setStream(s);
      captureProductEvent("reassessment_camera_ready", {
        priority_key: data?.reveal?.priority.key,
        track: data?.track || "career",
      });
    } catch {
      setMessage("Camera and microphone access are required for reassessment.");
    }
  };

  const stopRecording = () => {
    if (!recording) return;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    try { speechRef.current?.stop?.(); } catch {}
    try { recorderRef.current?.stop(); } catch {}
    setRecording(false);
  };

  const startRecording = () => {
    if (!stream || recording) return;
    chunksRef.current = [];
    transcriptRef.current = "";
    setSeconds(0);
    setMessage(null);

    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
    const mr = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 800_000, audioBitsPerSecond: 64_000 });
    recorderRef.current = mr;
    mr.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
    mr.onstop = () => uploadReassessment(new Blob(chunksRef.current, { type: "video/webm" }));

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SR) {
      try {
        const sr = new SR();
        sr.continuous = true;
        sr.interimResults = false;
        sr.lang = "en-US";
        sr.onresult = (e: any) => {
          for (let i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) transcriptRef.current += " " + String(e.results[i][0].transcript).trim();
          }
        };
        sr.onerror = () => {};
        sr.start();
        speechRef.current = sr;
      } catch {}
    }

    mr.start(100);
    setRecording(true);
    captureProductEvent("reassessment_recording_started", {
      priority_key: data?.reveal?.priority.key,
      track: data?.track || "career",
    });
    timerRef.current = setInterval(() => {
      setSeconds((s) => {
        if (s >= 89) {
          setTimeout(stopRecording, 0);
          return 90;
        }
        return s + 1;
      });
    }, 1000);
  };

  const uploadReassessment = async (blob: Blob) => {
    setBusy(true);
    try {
      const text = transcriptRef.current.trim();
      const up = await fetch("/api/recordings/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ext: "webm" }),
      });
      const uj = await up.json().catch(() => ({}));
      if (!up.ok) throw new Error(uj.error || "Could not prepare reassessment upload");

      const put = await fetch(uj.signedUrl, { method: "PUT", body: blob, headers: { "Content-Type": "video/webm" } });
      if (!put.ok) throw new Error(`Reassessment upload failed (${put.status})`);

      const track = data?.track || "career";
      const prompt = PROMPT_BY_TRACK[track] || PROMPT_BY_TRACK.career;
      const rec = await fetch("/api/recordings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: prompt, duration: Math.max(seconds, 30), videoPath: uj.path, audioUrl: "" }),
      });
      const rj = await rec.json().catch(() => ({}));
      if (!rec.ok) throw new Error(rj.error || "Could not save reassessment recording");

      // Review generation is separate from saving the recording. Preserve
      // the saved take even if provider analysis is unavailable.
      setScanState("pending");
      setScanDetail(null);
      try {
        const response = await fetch("/api/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recordingId: rj.recording.id, transcript: text || undefined }),
        });
        const result = await response.json().catch(() => ({}));
        if (response.ok || result.code === "SCAN_COMPLETE") {
          setScanState("complete");
        } else if (result.code === "SCAN_IN_PROGRESS") {
          setScanState("pending");
        } else {
          setScanState("failed");
          setScanDetail(typeof result.error === "string" ? result.error.slice(0, 200) : "AI analysis was not available.");
        }
      } catch {
        setScanState("failed");
        setScanDetail("AI analysis could not start because of a network error.");
      }

      captureProductEvent("reassessment_recording_completed", {
        priority_key: data?.reveal?.priority.key,
        track,
        transcript_available: Boolean(text),
      });
      stream?.getTracks().forEach((t) => t.stop());
      setStream(null);
      setDone(true);
    } catch (e: any) {
      setMessage(e.message || "The reassessment could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  if (status === "loading") {
    return <main className="min-h-screen bg-mesh text-white grid place-items-center"><div className="text-sm text-white/55">Restoring your coaching session...</div></main>;
  }

  if (status !== "authenticated") {
    return (
      <main className="min-h-screen bg-mesh text-white px-5 py-12 grid place-items-center">
        <section className="glass max-w-xl rounded-[28px] p-8 text-center">
          <div className="text-[10px] tracking-[0.24em] uppercase text-amber-200/70">LINGAUX coaching session</div>
          <h1 className="mt-4 font-serif text-3xl font-bold">Sign in to continue where you left off.</h1>
          <p className="mt-3 text-sm text-white/55">Your session is required to continue this coaching loop and keep your diagnostic, training, and progress evidence connected to the right profile.</p>
          <Link href="/" className="inline-flex mt-6 px-6 py-3 rounded-full bg-white text-black text-sm font-black">Return to LINGAUX to sign in</Link>
        </section>
      </main>
    );
  }

  if (loading) {
    return <main className="min-h-screen bg-mesh text-white grid place-items-center"><div className="text-sm text-white/55">Preparing your reassessment…</div></main>;
  }

  if (!data?.ready || !data.reveal) {
    return (
      <main className="min-h-screen bg-mesh text-white px-5 py-12">
        <div className="max-w-3xl mx-auto">
          <Link href="/scan" className="text-xs text-white/50 hover:text-white">← Back to Triple Scan</Link>
          <section className="mt-20 glass-card rounded-[30px] p-8 md:p-12 text-center">
            <div className="text-[11px] tracking-[0.24em] uppercase text-emerald-300 font-black">Reassessment</div>
            <h1 className="mt-4 font-serif text-4xl md:text-5xl font-bold">Train the priority first, then compare.</h1>
            <p className="mt-5 text-white/60 leading-relaxed max-w-xl mx-auto">{data?.error || data?.message || "Your coaching priority must be available before reassessment."}</p>
            <Link href="/train" className="inline-flex mt-8 px-6 py-3 rounded-full bg-white text-black text-sm font-black">Open priority training →</Link>
          </section>
        </div>
      </main>
    );
  }

  const reveal = data.reveal;
  const track = data.track || "career";
  const prompt = PROMPT_BY_TRACK[track] || PROMPT_BY_TRACK.career;

  if (done) {
    return (
      <main className="min-h-screen bg-mesh text-white px-5 py-12 grid place-items-center">
        <section className="max-w-3xl w-full glass-card rounded-[32px] p-8 md:p-11 text-center">
          <div className="text-[11px] tracking-[0.22em] uppercase text-emerald-300 font-black">Reassessment captured</div>
          <h1 className="mt-4 font-serif text-4xl md:text-6xl font-bold">Now we wait for evidence, not a feeling.</h1>
          <p className="mt-5 text-white/60 max-w-2xl mx-auto leading-relaxed">Your fresh take is saved. {scanState === "complete" ? "Triple Scan finished; the normal review unlock still applies before Progress Proof compares this take." : scanState === "pending" ? "Triple Scan is processing. Come back to review your feedback." : "Triple Scan did not complete; your recording is still saved. You can try the assessment again from the Review screen."}</p>
          {scanState === "failed" && scanDetail && <p role="status" className="mt-3 text-sm text-amber-200/80">{scanDetail}</p>}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/progress" className="rounded-full bg-white text-black px-6 py-3 text-sm font-black">Check Progress Proof →</Link>
            <Link href="/train" className="rounded-full border border-white/15 px-6 py-3 text-sm font-black text-white">Repeat training</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-mesh text-white px-5 py-8 md:py-12">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link href="/train" className="text-xs text-white/50 hover:text-white">← Priority Training</Link>
          <div className="text-[10px] tracking-[0.24em] uppercase text-white/40">LINGAUX • Reassessment</div>
        </div>

        <section className="glass-card rounded-[32px] p-7 md:p-10 relative overflow-hidden">
          <div className="absolute -right-28 -top-24 w-80 h-80 rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="relative grid lg:grid-cols-[1.1fr_0.9fr] gap-8 items-end">
            <div>
              <div className="inline-flex rounded-full bg-emerald-300 text-black px-3 py-1.5 text-[10px] tracking-[0.17em] font-black">COMPARISON ATTEMPT</div>
              <h1 className="mt-5 font-serif text-4xl md:text-6xl leading-[0.98] font-bold">Prove {reveal.priority.label.toLowerCase()} transferred.</h1>
              <p className="mt-5 text-white/65 leading-relaxed max-w-2xl">Use the same type of pressure you practiced. Don’t force a perfect performance and don’t chase the score. Speak naturally so LINGAUX can tell whether the behavior actually changed.</p>
            </div>
            <div className="glass rounded-3xl p-6 border-white/10">
              <div className="text-[11px] tracking-[0.18em] uppercase text-white/40">Target to beat</div>
              <p className="mt-3 text-sm text-white/75 leading-relaxed">{reveal.reassessmentTarget}</p>
            </div>
          </div>
        </section>

        <section className="grid lg:grid-cols-[1.15fr_0.85fr] gap-6">
          <div className="glass-card rounded-[32px] p-5 md:p-6">
            {!stream ? (
              <div className="aspect-video rounded-3xl border border-white/10 bg-black/30 grid place-items-center text-center p-8">
                <div>
                  <div className="text-sm text-white/55">One fresh take • 60–90 seconds</div>
                  <button onClick={prepare} className="mt-5 rounded-full bg-white text-black px-6 py-3 text-sm font-black">Enable camera & mic</button>
                </div>
              </div>
            ) : (
              <>
                <div className="aspect-video rounded-3xl overflow-hidden bg-black/50 border border-white/10 relative">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover -scale-x-100" />
                  <div className="absolute top-4 left-4 rounded-full bg-black/70 px-3 py-1.5 text-xs font-black">{String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")} / 01:30</div>
                </div>
                <div className="mt-5 flex items-center gap-3">
                  {!recording ? (
                    <button onClick={startRecording} disabled={busy} className="rounded-full bg-white text-black px-6 py-3 text-sm font-black disabled:opacity-50">Start reassessment</button>
                  ) : (
                    <button onClick={stopRecording} className="rounded-full bg-rose-400 text-black px-6 py-3 text-sm font-black">Stop & compare</button>
                  )}
                  <div className="text-xs text-white/45">Same pressure. Fresh take. No scripting.</div>
                </div>
              </>
            )}
            {busy && <div className="mt-4 text-sm text-white/60">Saving reassessment and starting Triple Scan…</div>}
            {message && <div className="mt-4 text-sm text-amber-200">{message}</div>}
          </div>

          <aside className="glass-card rounded-[32px] p-7 md:p-8 h-fit">
            <div className="text-[11px] tracking-[0.22em] uppercase text-violet-300 font-black">Matched pressure</div>
            <h2 className="mt-4 font-serif text-3xl font-bold">Use the same skill in context.</h2>
            <p className="mt-5 text-lg leading-relaxed text-white/80">{prompt}</p>
            <div className="mt-7 pt-6 border-t border-white/10">
              <div className="text-[10px] font-black tracking-[0.18em] text-emerald-300">ONLY WATCH THIS</div>
              <div className="mt-2 text-sm font-bold">{reveal.priority.label}</div>
              <div className="mt-4 space-y-2">
                {reveal.successCriteria.slice(0, 3).map((item, i) => (
                  <div key={item} className="flex gap-3 text-xs text-white/60"><span className="text-emerald-300 font-black">0{i + 1}</span><span>{item}</span></div>
                ))}
              </div>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
