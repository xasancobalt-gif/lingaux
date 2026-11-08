import Link from "next/link";
import { Product } from "@/components/StoreProvider";

export function ProductCard({ product }: { product: Product }) {
  const hasDiscount = !!product.salePrice && product.salePrice < product.regularPrice;
  const discount = hasDiscount ? Math.round((1 - product.salePrice! / product.regularPrice) * 100) : 0;
  const price = (product.salePrice ?? product.regularPrice) / 100;
  const regPrice = product.regularPrice / 100;
  const isAccess = product.ctaType === "access";

  return (
    <Link
      href={`/store/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-white/[0.06] bg-[#161622] transition duration-300 ease-out hover:-translate-y-1.5 hover:border-[#8B5CF6]/45 hover:shadow-[0_20px_60px_rgba(0,0,0,0.55),0_0_28px_rgba(139,92,246,0.12)]"
    >
      <div className="relative overflow-hidden">
        {product.image ? (
          <img src={product.image} alt={product.name} className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105 group-hover:brightness-110" loading="lazy" />
        ) : (
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br from-[#1D1D2B] via-[#14141d] to-[#0B0B0F]">
            <div aria-hidden="true" className="absolute inset-0 opacity-[0.04] transition duration-500 group-hover:scale-110" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "36px 36px" }} />
            <span className="text-6xl font-bold text-[#D4AF37]/35 transition duration-500 group-hover:text-[#D4AF37]/60" style={{ fontFamily: "var(--font-grotesk)" }}>{product.name.slice(0, 1)}</span>
          </div>
        )}
        {hasDiscount && (
          <span className="absolute left-4 top-4 rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-extrabold text-[#0B0B0F] shadow-lg">
            Save {discount}%
          </span>
        )}
        {isAccess && (
          <span className="gold-chip absolute left-4 top-4 rounded-full px-3 py-1 text-[11px] font-extrabold shadow-lg">
            Open access
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg leading-snug font-bold text-white transition group-hover:text-[#c9b4fa]">{product.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-white/50">{product.shortDesc}</p>

        <div className="mt-auto flex items-end justify-between pt-4">
          {isAccess ? (
            <span className="gold-chip rounded-full px-3 py-1 text-[11px] font-extrabold">Included — open access</span>
          ) : (
            <div>
              <span className="gold-text text-xl font-bold" style={{ fontFamily: "var(--font-grotesk)" }}>₹{price.toLocaleString("en-IN")}</span>
              {hasDiscount && <span className="ml-2 text-sm text-white/35 line-through">₹{regPrice.toLocaleString("en-IN")}</span>}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}