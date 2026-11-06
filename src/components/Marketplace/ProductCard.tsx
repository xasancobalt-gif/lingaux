import Link from "next/link";
import { Product } from "@/components/StoreProvider";

export function ProductCard({ product }: { product: Product }) {
  const discount = product.regularPrice > 0 && (product.salePrice ?? product.regularPrice) !== product.regularPrice
    ? Math.round((1 - (product.salePrice! / product.regularPrice)) * 100)
    : 0;

  const price = (product.salePrice ?? product.regularPrice) / 100;
  const regPrice = product.regularPrice / 100;

  return (
    <div className="glass-card flex flex-col overflow-hidden rounded-2xl bg-[#0A0A0F]/80 p-0 shadow-xl hover:shadow-2xl transition-all">
      {product.image ? (
        <img src={product.image} alt={product.name} className="aspect-video w-full object-cover" loading="lazy" />
      ) : (
        <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-[#1e293b] to-[#0f172a]">
          <span className="text-3xl font-bold text-amber-300/30">📄</span>
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-lg font-semibold text-white line-clamp-2">{product.name}</h3>
        <p className="mt-1 text-sm text-amber-200/80 line-clamp-2">{product.shortDesc}</p>

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {discount > 0 && (
              <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                -{discount}% OFF
              </span>
            )}
          </div>
          <div className="text-right">
            <span className="text-xl font-bold text-white">₹{price}</span>
            {product.salePrice && (
              <span className="block text-sm text-amber-300/60 line-through">₹{regPrice}</span>
            )}
          </div>
        </div>

        <Link
          href={`/store/products/${product.slug}`}
          className="mt-4 w-full justify-center rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-amber-300"
        >
          View Details
        </Link>
      </div>
    </div>
  );
}