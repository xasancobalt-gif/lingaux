"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";

// Standalone auth card — same credentials + Google flow the platform always used.
export function AuthCard() {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/";
  const [mode, setMode] = useState<"signup" | "signin">(params.get("mode") === "signup" ? "signup" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const r = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || "Could not create your account.");
      }

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl,
      });

      if (result?.error) throw new Error("Email or password is incorrect.");
      window.location.href = callbackUrl;
    } catch (e: any) {
      setError(e?.message || "Could not continue. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="glass-card w-full max-w-md rounded-3xl border-white/15 p-8 shadow-2xl">
      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-200">LINGAUX</div>
      <h1 className="mt-2 text-3xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>
        {mode === "signup" ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mt-1 text-sm text-white/50">
        {mode === "signup" ? "One account for every product and the Academy." : "Access your purchases, downloads and training."}
      </p>

      <button
        onClick={() => signIn("google", { callbackUrl })}
        className="mt-6 w-full cursor-pointer rounded-xl bg-white py-3 font-black text-black transition hover:bg-zinc-100"
      >
        Continue with Google
      </button>

      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] text-white/35">or use email</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); submit(); }}
        className="space-y-3"
      >
        {mode === "signup" && (
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" autoComplete="name" className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-amber-300/40" />
        )}
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" type="email" className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-amber-300/40" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password • min 8 chars" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-amber-300/40" />
        {error && <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">{error}</div>}
        <button disabled={busy} className="w-full cursor-pointer rounded-xl bg-amber-400 py-3 font-black text-slate-900 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60">
          {busy ? "Please wait…" : mode === "signup" ? "Create account →" : "Sign in →"}
        </button>
      </form>

      <p className="mt-4 text-center text-xs text-white/45">
        {mode === "signup" ? "Already have an account?" : "New to LINGAUX?"}{" "}
        <button onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setError(null); }} className="cursor-pointer font-bold text-white hover:underline">
          {mode === "signup" ? "Log in" : "Create one"}
        </button>
      </p>
    </div>
  );
}