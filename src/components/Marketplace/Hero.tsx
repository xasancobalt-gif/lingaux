import Link from "next/link";

const stats = [
  { value: "3,000+", label: "Pages of content" },
  { value: "10,000+", label: "Learners" },
  { value: "4.9/5", label: "Average rating" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-amber-400/[0.07] blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-amber-400/[0.05] blur-3xl" />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "56px 56px" }} />
      </div>

      <div className="container relative mx-auto max-w-6xl px-4 pb-20 pt-20 md:pt-28">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.35em] text-amber-300/80">The digital products store</p>
          <h1 className="mt-5 text-5xl leading-[1.05] font-bold text-white md:text-7xl" style={{ fontFamily: "var(--font-cormorant)" }}>
            Learning worth<br />
            <span className="text-amber-400">keeping forever.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/60">
            Premium worksheets and our complete AI communication academy. One payment, instant download, lifetime access — no subscriptions, ever.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/#featured"
              className="w-full rounded-2xl bg-amber-400 px-8 py-4 text-base font-extrabold text-slate-900 shadow-[0_8px_30px_rgba(251,191,36,0.25)] transition hover:-translate-y-0.5 hover:bg-amber-300 sm:w-auto"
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

          <dl className="mx-auto mt-12 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-8">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="text-2xl font-extrabold text-white md:text-3xl">{s.value}</dd>
                <dd className="mt-1 text-xs uppercase tracking-wider text-white/40">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}