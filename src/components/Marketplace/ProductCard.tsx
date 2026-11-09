import Link from "next/link";
import { Product } from "@/components/StoreProvider";
import { useCurrency } from "@/lib/currency";

export function ProductCard({ product }: { product: Product }) {
  const { fmt } = useCurrency();
  const hasDiscount = !!product.salePrice && product.salePrice < product.regularPrice;
  const discount = hasDiscount ? Math.round((1 - product.salePrice! / product.regularPrice) * 100) : 0;
  const price = (product.salePrice ?? product.regularPrice) / 100;
  const regPrice = product.regularPrice / 100;

  return (
    <Link
      href={`/store/products/${product.slug}`}
      className={`edge-run ${["", "delay-1", "delay-2", "delay-3"][product.slug.length % 4]} group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition duration-300 ease-out hover:-translate-y-1.5 hover:border-amber-300/40 hover:shadow-[0_20px_60px_rgba(0,0,0,0.55),0_0_24px_rgba(251,191,36,0.10)]`}
    >
      <div className="relative overflow-hidden">
        {product.image ? (
          <img src={product.image} alt={product.name} className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105 group-hover:brightness-110" loading="lazy" />
        ) : (
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br from-[#14141d] via-[#0d0d15] to-[#06060A]">
            <div aria-hidden="true" className="absolute inset-0 opacity-[0.04] transition duration-500 group-hover:scale-110" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "36px 36px" }} />
            <span className="text-6xl font-bold text-amber-400/35 transition duration-500 group-hover:text-amber-400/60" style={{ fontFamily: "var(--font-cormorant)" }}>{product.name.slice(0, 1)}</span>
          </div>
        )}
        {hasDiscount && (
          <span className="absolute left-4 top-4 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-slate-900 shadow-lg">
            SAVE {discount}%
          </span>
        )}
        {product.ctaType === "access" && (
          <span className="absolute left-4 top-4 rounded-full bg-sky-400/90 px-3 py-1 text-[11px] font-extrabold text-slate-900 shadow-lg">
            OPEN ACCESS
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg leading-snug font-bold text-white transition group-hover:text-amber-300">{product.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-white/50">{product.shortDesc}</p>

        <div className="mt-auto flex items-end justify-between pt-4">
          {product.ctaType === "access" ? (
            <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-sky-300 transition group-hover:gap-2">
              Open access
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </span>
          ) : (
            <div>
              <span suppressHydrationWarning className="text-xl font-extrabold text-white">{fmt(product.salePrice ?? product.regularPrice)}</span>
              {hasDiscount && <span suppressHydrationWarning className="ml-2 text-sm text-white/35 line-through">{fmt(product.regularPrice)}</span>}
            </div>
          )}
          {product.ctaType !== "access" && (
            <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-amber-300/90 transition group-hover:gap-2">
              View
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}