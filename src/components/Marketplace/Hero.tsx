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
        <div className="orb-a absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[#8B5CF6]/15 blur-3xl" />
        <div className="orb-b absolute bottom-0 right-0 h-80 w-80 rounded-full bg-[#8B5CF6]/10 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.035]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "56px 56px" }} />
      </div>

      <div className="container relative mx-auto max-w-6xl px-4 pb-20 pt-20 md:pt-28">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="hero-rise text-5xl leading-[1.04] font-bold tracking-tight text-white md:text-7xl" style={{ fontFamily: "var(--font-grotesk)", animationDelay: "0ms" }}>
            Learning worth keeping forever.
          </h1>
          <p className="hero-rise mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/60" style={{ animationDelay: "120ms" }}>
            Premium worksheets and our complete AI communication academy. One payment, instant download, lifetime access — no subscriptions, ever.
          </p>

          <div className="hero-rise mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row" style={{ animationDelay: "240ms" }}>
            <Link
              href="/#catalog"
              className="btn-violet w-full rounded-2xl px-8 py-4 text-base font-extrabold shadow-[0_8px_30px_rgba(139,92,246,0.35)] transition hover:-translate-y-0.5 sm:w-auto"
            >
              Shop bestsellers
            </Link>
            <Link
              href="/store/products/lingaux-platform"
              className="w-full rounded-2xl border border-white/15 bg-[#161622] px-8 py-4 text-base font-bold text-white transition hover:border-[#8B5CF6]/50 hover:bg-[#1D1D2B] sm:w-auto"
            >
              Explore the Academy
            </Link>
          </div>

          <dl className="hero-rise mx-auto mt-12 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-8" style={{ animationDelay: "360ms" }}>
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="gold-text text-2xl font-bold md:text-3xl" style={{ fontFamily: "var(--font-grotesk)" }}><CountUp value={s.value} /></dd>
                <dd className="mt-1 text-xs uppercase tracking-wider text-white/40">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}