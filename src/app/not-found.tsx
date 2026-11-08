import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#06060A] p-6 text-white">
      <div className="glass-card w-full max-w-md rounded-3xl p-10 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-amber-300/70">404</p>
        <h1 className="mt-3 text-4xl font-bold" style={{ fontFamily: "var(--font-cormorant)" }}>
          This page doesn't exist
        </h1>
        <p className="mt-3 text-sm text-white/60">
          The page may have moved, or the product is no longer available.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-2xl bg-amber-400 px-8 py-3.5 font-extrabold text-slate-900 transition hover:bg-amber-300"
        >
          Back to the marketplace
        </Link>
        <div className="mt-4 flex justify-center gap-4 text-sm text-white/50">
          <Link href="/refund" className="transition hover:text-amber-200">Refunds</Link>
          <Link href="/privacy" className="transition hover:text-amber-200">Privacy</Link>
          <Link href="/terms" className="transition hover:text-amber-200">Terms</Link>
        </div>
      </div>
    </div>
  );
}