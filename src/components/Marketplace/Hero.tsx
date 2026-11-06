import Link from "next/link";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#06060A] to-[#1e293b]">
      <div className="absolute inset-0">
        <div className="absolute -top-40 -left-40 w-80 h-80 bg-amber-400/10 rounded-full filter blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-amber-400/10 rounded-full filter blur-3xl" />
      </div>

      <div className="container mx-auto px-4 py-20 lg:py-32">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="mb-6 text-5xl font-bold text-white md:text-6xl">
            Educational Digital Products
          </h1>
          <p className="mb-8 text-xl text-amber-200/80 md:text-lg">
            Download printable worksheets, learning apps, templates, and games for kids ages 3-10. Instant PDF downloads, no subscription required.
          </p>

          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/store"
              className="inline-flex items-center justify-center rounded-xl bg-amber-400 px-8 py-3 text-lg font-bold text-slate-900 shadow-lg transition hover:bg-amber-300"
            >
              Browse Products
            </Link>
            <Link
              href="/store/category/worksheets"
              className="inline-flex items-center justify-center rounded-xl border border-amber-300/40 bg-black/20 px-8 py-3 text-lg font-medium text-amber-100 transition hover:bg-amber-400/10"
            >
              Worksheets
            </Link>
          </div>

          <div className="mt-12 flex items-center justify-center gap-8 text-sm text-amber-200/60">
            <div className="flex items-center gap-2">
              <span className="text-2xl">✓</span>
              <span>Instant Download</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">✓</span>
              <span>No Subscription</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">✓</span>
              <span>Cheapest in India</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}