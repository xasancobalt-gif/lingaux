"use client";

import Link from "next/link";
import { CountUp } from "./CountUp";
import { ProductMockup } from "./ProductMockup";

const stats = [
  { value: "3,000+", label: "Pages of content" },
  { value: "10,000+", label: "Learners" },
  { value: "4.9/5", label: "Average rating" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0">
        {/* Enhanced ambient orbs - richer but still transform-only */}
        <div className="orb-a absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[#8B5CF6]/15 blur-3xl" />
        <div className="orb-b absolute bottom-0 right-0 h-80 w-80 rounded-full bg-[#8B5CF6]/10 blur-3xl" />
        {/* Additional gold orb for value accent */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-[#D4AF37]/08 blur-3xl animate-pulse-glow-slow" />
        {/* Subtle grid texture */}
        <div className="absolute inset-0 opacity-[0.025]" style={{
          backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)",
          backgroundSize: "64px 64px"
        }} />
      </div>

      <div className="container relative mx-auto max-w-6xl px-4 pb-20 pt-20 md:pt-28">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="hero-rise text-5xl leading-[1.02] font-extrabold tracking-[-0.02em] text-white md:text-8xl lg:text-9xl" style={{ fontFamily: "var(--font-grotesk)", animationDelay: "0ms" }}>
            Learning worth<br className="hidden sm:block" />keeping forever.
          </h1>
          <p className="hero-rise mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-white/70" style={{ animationDelay: "120ms" }}>
            Premium worksheets and our complete AI communication academy. One payment, instant download, lifetime access — no subscriptions, ever.
          </p>

          <div className="hero-rise mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row" style={{ animationDelay: "220ms" }}>
            <Link
              href="/#catalog"
              className="btn-violet w-full rounded-2xl px-10 py-4.5 text-base font-extrabold shadow-[0_12px_40px_rgba(139,92,246,0.4),0_0_0_1px_rgba(139,92,246,0.5)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_50px_rgba(139,92,246,0.5),0_0_0_1px_rgba(139,92,246,0.6)] sm:w-auto"
            >
              Shop bestsellers
            </Link>
            <Link
              href="/store/products/lingaux-platform"
              className="w-full rounded-2xl border border-white/15 bg-[#161622]/80 backdrop-blur-xl px-10 py-4.5 text-base font-bold text-white transition hover:border-[#8B5CF6]/50 hover:bg-[#1D1D2B]/80 sm:w-auto"
            >
              Explore the Academy
            </Link>
          </div>

          <dl className="hero-rise mx-auto mt-14 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-8" style={{ animationDelay: "340ms" }}>
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="gold-text text-3xl font-extrabold md:text-4xl lg:text-5xl" style={{ fontFamily: "var(--font-grotesk)" }}><CountUp value={s.value} /></dd>
                <dd className="mt-1.5 text-xs uppercase tracking-wider text-white/45">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Featured Product Showcase - Large Product Mockup */}
        <div className="hero-rise mt-16 relative mx-auto max-w-4xl" style={{ animationDelay: "420ms" }}>
          <ProductMockup
            variant="workbook-open"
            accentColor="violet"
            size="xl"
            animated={true}
            seed={42}
            className="mx-auto"
          />
          {/* Subtle label */}
          <p className="mt-6 text-center text-sm font-medium uppercase tracking-[0.2em] text-[#D4AF37]/70">
            SparkSteps PlayLab • Cyber-Luxury Digital Products
          </p>
        </div>
      </div>
    </section>
  );
}