import Link from "next/link";
import { CountUp } from "./CountUp";

const stats = [
  { value: "3,000+", label: "Pages of content" },
  { value: "10,000+", label: "Learners" },
  { value: "4.9/5", label: "Average rating" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0">
        <div className="orb-a absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-amber-400/[0.08] blur-3xl" />
        <div className="orb-b absolute bottom-0 right-0 h-80 w-80 rounded-full bg-amber-400/[0.06] blur-3xl" />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "56px 56px" }} />
      </div>

      <div className="container relative mx-auto max-w-6xl px-4 pb-20 pt-20 md:pt-28">
        <div className="mx-auto max-w-3xl text-center">
          <p className="hero-rise text-xs font-extrabold uppercase tracking-[0.35em] text-amber-300/80" style={{ animationDelay: "0ms" }}>
            The digital products store
          </p>
          <h1 className="hero-rise mt-5 text-5xl leading-[1.05] font-bold text-white md:text-7xl" style={{ fontFamily: "var(--font-cormorant)", animationDelay: "90ms" }}>
            Learning worth<br />
            <span className="text-gradient-gold">keeping forever.</span>
          </h1>
          <p className="hero-rise mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/60" style={{ animationDelay: "180ms" }}>
            Premium worksheets and our complete AI communication academy. One payment, instant download, lifetime access — no subscriptions, ever.
          </p>

          <div className="hero-rise mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row" style={{ animationDelay: "270ms" }}>
            <Link
              href="/#catalog"
              className="btn-gold w-full rounded-2xl bg-amber-400 px-8 py-4 text-base font-extrabold text-slate-900 shadow-[0_8px_30px_rgba(251,191,36,0.25)] transition hover:-translate-y-0.5 hover:bg-amber-300 sm:w-auto"
            >
              Shop bestsellers
            </Link>
            <Link
              href="/store/products/lingaux-platform"
              className="w-full rounded-2xl border border-white/15 bg-white/[0.04] px-8 py-4 text-base font-bold text-white transition hover:bg-white/10 sm:w-auto"
            >
              Explore the Academy
            </Link>
          </div>

          <dl className="hero-rise mx-auto mt-12 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-8" style={{ animationDelay: "360ms" }}>
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="text-2xl font-extrabold text-white md:text-3xl"><CountUp value={s.value} /></dd>
                <dd className="mt-1 text-xs uppercase tracking-wider text-white/40">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}