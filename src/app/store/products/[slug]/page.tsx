import { notFound } from "next/navigation";
import { Product, useStore } from "@/components/StoreProvider";
import { CheckoutModal } from "@/components/Store/CheckoutModal";
import { useState } from "react";

export const dynamicParams = false;

export async function generateStaticParams() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'https://lingaux.online'}/api/store/products?status=published`, { next: { revalidate: 3600 } });
  const data = await res.json();
  return data.products.map((p: Product) => ({ slug: p.slug }));
}

export default function ProductDetailPage({ params }: { params: { slug: string } }) {
  return (
    <StoreProvider>
      <ProductDetail slug={params.slug} />
    </StoreProvider>
  );
}

function ProductDetail({ slug }: { slug: string }) {
  const { products, isLoading } = useStore();
  const [showCheckout, setShowCheckout] = useState(false);
  const product = products.find(p => p.slug === slug);

  if (isLoading) return <div className="p-8">Loading...</div>;
  if (!product) return notFound();

  const price = (product.salePrice ?? product.regularPrice) / 100;
  const regPrice = product.regularPrice / 100;

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#06060A] to-[#0A0A0F] text-white">
      <div className="container mx-auto px-4 py-12">
        <button onClick={() => history.back()} className="mb-6 text-amber-300/80 hover:text-amber-200">
          ← Back to Shop
        </button>

        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            {product.image ? (
              <img src={product.image} alt={product.name} className="w-full rounded-2xl object-cover" />
            ) : (
              <div className="flex aspect-video items-center justify-center rounded-2xl bg-gradient-to-br from-[#1e293b] to-[#0f172a]">
                <span className="text-6xl font-bold text-amber-300/30">📄</span>
              </div>
            )}
          </div>

          <div>
            <h1 className="mb-4 text-3xl font-bold text-white">{product.name}</h1>
            <p className="mb-4 text-amber-200/80">{product.fullDesc || product.shortDesc}</p>
            <div className="mb-6 flex items-center gap-4">
              <span className="text-2xl font-bold text-white">₹{price}</span>
              {product.salePrice && <span className="text-amber-300/60 line-through">₹{regPrice}</span>}
            </div>

            <button
              onClick={() => setShowCheckout(true)}
              className="w-full rounded-xl bg-amber-400 px-6 py-3 text-lg font-bold text-slate-900 hover:bg-amber-300"
            >
              Buy Now
            </button>
          </div>
        </div>

        <section className="mt-12 border-t border-amber-300/10 pt-8">
          <h2 className="mb-4 text-2xl font-bold text-white">What's Included</h2>
          <p className="text-amber-200/80">{product.whatsIncluded || product.shortDesc}</p>
          <h2 className="mt-6 mb-4 text-xl font-bold text-white">Details</h2>
          <ul className="list-disc space-y-2 pl-5 text-amber-200/80">
            <li>Format: {product.format}</li>
            <li>Target Age: {product.targetAudience || "3-8 years"}</li>
            <li>License: {product.license}</li>
          </ul>
        </section>
      </div>

      {showCheckout && (
        <CheckoutModal
          product={product}
          open={showCheckout}
          onClose={() => setShowCheckout(false)}
          coins={0}
        />
      )}
    </main>
  );
}