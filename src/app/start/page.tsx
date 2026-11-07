"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ANALYTICS_EVENTS, captureProductEvent } from "@/lib/analytics";

const TRACKS = [
  { key: "career", title: "Career", desc: "Interviews, meetings, promotion conversations", prompt: "Tell me why you are the right person to solve an important problem at work. Give one specific example and finish with a clear conclusion." },
  { key: "social", title: "Social", desc: "Confidence, stories, everyday conversation", prompt: "Tell a short story about a moment you changed your mind about someone or something. Make it easy to follow and end with what you learned." },
  { key: "creator", title: "Creator", desc: "Hooks, storytelling, camera presence", prompt: "Pitch a video idea you genuinely care about. Hook the viewer quickly, explain why it matters, and end with the one thing you want them to remember." },
  { key: "leadership", title: "Leadership", desc: "Updates, persuasion, difficult conversations", prompt: "Give a concise update on a project that is not going perfectly. Explain the situation, the decision you recommend, and what you need from the listener." },
] as const;

type TrackKey = typeof TRACKS[number]["key"];

type Snapshot = { words: number; fillers: number; wpm: number };

export default function DiagnosticStartPage() {
  const { status } = useSession();
  const [track, setTrack] = useState<TrackKey>("career");
  const [step, setStep] = useState<"choose" | "record" | "done">("choose");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [scanState, setScanState] = useState<"complete" | "pending" | "failed" | "idle">("idle");
  const [scanDetail, setScanDetail] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const transcriptRef = useRef("");
  const speechRef = useRef<any>(null);

  const selected = useMemo(() => TRACKS.find((t) => t.key === track)!, [track]);

  useEffect(() => {
    if (stream && videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  useEffect(() => () => {
    stream?.getTracks().forEach((t) => t.stop());
    if (timerRef.current) clearInterval(timerRef.current);
    try { speechRef.current?.stop?.(); } catch {}
  }, [stream]);

  const continueToDiagnostic = async () => {
    if (status !== "authenticated") return;
    setBusy(true);
    setMessage(null);
    try {
      const r = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ track }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Could not save your training track");
      captureProductEvent(ANALYTICS_EVENTS.diagnosticStarted, { track, format: "90_second_baseline" });
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720, facingMode: "user" }, audio: true });
      setStream(s);
      setStep("record");
    } catch (e: any) {
      setMessage(e.message || "Camera and microphone access are required for the baseline.");
    } finally {
      setBusy(false);
    }
  };

  const startRecording = () => {
    if (!stream || recording) return;
    chunksRef.current = [];
    transcriptRef.current = "";
    setSnapshot(null);
    setSeconds(0);
    setMessage(null);

    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
    const mr = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 800_000, audioBitsPerSecond: 64_000 });
    recorderRef.current = mr;
    mr.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
    mr.onstop = () => uploadBaseline(new Blob(chunksRef.current, { type: "video/webm" }));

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

  const stopRecording = () => {
    if (!recording) return;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    try { speechRef.current?.stop?.(); } catch {}
    try { recorderRef.current?.stop(); } catch {}
    setRecording(false);
  };

  const uploadBaseline = async (blob: Blob) => {
    setBusy(true);
    try {
      const text = transcriptRef.current.trim();
      if (text) {
        const words = text.split(/\s+/).filter(Boolean).length;
        const fillers = (text.match(/\b(um+|uh+|hmm+|like|you know|basically|actually|literally|sort of|kind of)\b/gi) || []).length;
        const duration = Math.max(seconds, 1);
        const wpm = Math.round(words / (duration / 60));
        setSnapshot({ words, fillers, wpm });
      }

      const up = await fetch("/api/recordings/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ext: "webm" }),
      });
      const uj = await up.json().catch(() => ({}));
      if (!up.ok) throw new Error(uj.error || "Could not prepare the baseline upload");

      const put = await fetch(uj.signedUrl, { method: "PUT", body: blob, headers: { "Content-Type": "video/webm" } });
      if (!put.ok) throw new Error(`Baseline upload failed (${put.status})`);

      const rec = await fetch("/api/recordings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: selected.prompt, duration: Math.max(seconds, 30), videoPath: uj.path, audioUrl: "" }),
      });
      const rj = await rec.json().catch(() => ({}));
      if (!rec.ok) throw new Error(rj.error || "Could not save the baseline recording");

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

      captureProductEvent(ANALYTICS_EVENTS.diagnosticCompleted, {
        track,
        format: "90_second_baseline",
        transcript_available: Boolean(text),
      });
      stream?.getTracks().forEach((t) => t.stop());
      setStream(null);
      setStep("done");
    } catch (e: any) {
      setMessage(e.message || "The baseline could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  if (status === "loading") {
    return <main className="min-h-screen bg-mesh text-white grid place-items-center"><div className="text-white/50 text-sm">Preparing your diagnostic…</div></main>;
  }

  if (status !== "authenticated") {
    return (
      <main className="min-h-screen bg-mesh text-white px-5 py-12 grid place-items-center">
        <div className="max-w-xl w-full glass-card rounded-[32px] p-8 md:p-10 text-center">
          <div className="text-[11px] tracking-[0.24em] uppercase text-violet-300 font-black">LINGAUX Diagnostic</div>
          <h1 className="mt-4 font-serif text-4xl md:text-5xl font-bold">Sign in, then find your first bottleneck.</h1>
          <p className="mt-4 text-white/60">Your diagnostic becomes part of your private progress history, so LINGAUX needs an account before recording.</p>
          <Link href="/platform?auth=signin&callbackUrl=/start" className="inline-flex mt-7 rounded-full bg-white text-black px-6 py-3 text-sm font-black">Sign in to start →</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-mesh text-white px-5 py-8 md:py-12">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="text-xs text-white/50 hover:text-white">← Dashboard</Link>
          <div className="text-[10px] tracking-[0.24em] uppercase text-white/40">LINGAUX • First Diagnostic</div>
        </div>

        {step === "choose" && (
          <section className="mt-12 glass-card rounded-[32px] p-7 md:p-10">
            <div className="max-w-2xl">
              <div className="text-[11px] tracking-[0.22em] uppercase text-violet-300 font-black">Step 1 of 2</div>
              <h1 className="mt-4 font-serif text-4xl md:text-6xl font-bold leading-[0.98]">What kind of communication matters most right now?</h1>
              <p className="mt-5 text-white/60 leading-relaxed">Choose the context. Don’t choose your weakness—LINGAUX should diagnose that from your speaking.</p>
            </div>
            <div className="mt-8 grid md:grid-cols-2 gap-4">
              {TRACKS.map((t) => (
                <button key={t.key} onClick={() => setTrack(t.key)} className={`text-left rounded-3xl border p-5 transition ${track === t.key ? "border-violet-300/60 bg-violet-500/10" : "border-white/10 bg-white/[0.03] hover:border-white/20"}`}>
                  <div className="text-lg font-black">{t.title}</div>
                  <div className="mt-2 text-sm text-white/55">{t.desc}</div>
                </button>
              ))}
            </div>
            {message && <div className="mt-5 text-sm text-amber-200">{message}</div>}
            <button onClick={continueToDiagnostic} disabled={busy} className="mt-7 rounded-full bg-white text-black px-6 py-3 text-sm font-black disabled:opacity-50">{busy ? "Preparing camera…" : "Continue to 90-second baseline →"}</button>
          </section>
        )}

        {step === "record" && (
          <section className="mt-8 grid lg:grid-cols-[1.15fr_0.85fr] gap-6">
            <div className="glass-card rounded-[32px] p-5 md:p-6">
              <div className="aspect-video rounded-3xl overflow-hidden bg-black/50 border border-white/10 relative">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover -scale-x-100" />
                <div className="absolute top-4 left-4 rounded-full bg-black/70 px-3 py-1.5 text-xs font-black">{String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")} / 01:30</div>
              </div>
              <div className="mt-5 flex items-center gap-3">
                {!recording ? (
                  <button onClick={startRecording} disabled={busy} className="rounded-full bg-white text-black px-6 py-3 text-sm font-black">Start baseline</button>
                ) : (
                  <button onClick={stopRecording} className="rounded-full bg-rose-400 text-black px-6 py-3 text-sm font-black">Stop & analyze</button>
                )}
                <div className="text-xs text-white/45">Aim for 60–90 seconds. One take. No scripting.</div>
              </div>
              {busy && <div className="mt-4 text-sm text-white/60">Saving your baseline and starting Triple Scan…</div>}
              {message && <div className="mt-4 text-sm text-amber-200">{message}</div>}
            </div>
            <div className="glass-card rounded-[32px] p-7 md:p-8 h-fit">
              <div className="text-[11px] tracking-[0.22em] uppercase text-violet-300 font-black">Your prompt</div>
              <h2 className="mt-4 font-serif text-3xl font-bold">Speak naturally. We need signal, not perfection.</h2>
              <p className="mt-5 text-lg leading-relaxed text-white/80">{selected.prompt}</p>
              <div className="mt-7 pt-6 border-t border-white/10 text-sm text-white/50 leading-relaxed">LINGAUX will use this as your baseline. Full review remains subject to the normal review-unlock rules; the immediate snapshot only uses what your browser can measure locally.</div>
            </div>
          </section>
        )}

        {step === "done" && (
          <section className="mt-12 glass-card rounded-[32px] p-8 md:p-11">
            <div className="text-[11px] tracking-[0.22em] uppercase text-emerald-300 font-black">Baseline captured</div>
            <h1 className="mt-4 font-serif text-4xl md:text-6xl font-bold">Now LINGAUX has something real to coach.</h1>
            <p className="mt-5 text-white/60 max-w-2xl leading-relaxed">Your first recording is saved. {scanState === "complete" ? "Triple Scan finished; the usual review unlock applies." : scanState === "pending" ? "Triple Scan is processing. Check Review for the result." : "Triple Scan could not complete, but your recording is safely saved. Open Review to retry later."}</p>
            {scanState === "failed" && scanDetail && <p role="status" className="mt-3 text-sm text-amber-200/80">{scanDetail}</p>}
            {snapshot && (
              <div className="mt-7 grid sm:grid-cols-3 gap-3 max-w-2xl">
                <div className="glass rounded-2xl p-4"><div className="text-2xl font-black">{snapshot.wpm}</div><div className="text-xs text-white/45 mt-1">words/minute</div></div>
                <div className="glass rounded-2xl p-4"><div className="text-2xl font-black">{snapshot.fillers}</div><div className="text-xs text-white/45 mt-1">fillers detected locally</div></div>
                <div className="glass rounded-2xl p-4"><div className="text-2xl font-black">{snapshot.words}</div><div className="text-xs text-white/45 mt-1">words captured</div></div>
              </div>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/platform?tab=practice" className="rounded-full bg-white text-black px-6 py-3 text-sm font-black">Start training →</Link>
              <Link href="/platform?tab=review" className="rounded-full border border-white/15 px-6 py-3 text-sm font-black text-white">Open Triple Scan</Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
