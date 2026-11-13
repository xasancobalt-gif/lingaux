"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useStore } from "@/components/StoreProvider";
import { CheckoutModal } from "@/components/Store/CheckoutModal";
import { useCurrency } from "@/lib/currency";
import { Footer } from "@/components/Marketplace/Footer";

export interface DetailProduct {
  id: string; slug: string; name: string; shortDesc: string; fullDesc: string;
  category: string; subcategory?: string; image?: string; gallery?: string;
  regularPrice: number; salePrice?: number; format: string;
  whatsIncluded: string; targetAudience: string; benefits: string; requirements: string;
  license: string; relatedSlugs?: string; featured: boolean;
  ctaType?: string; ctaLabel?: string; accessUrl?: string | null;
  urgencyNote?: string; socialProofNote?: string; guaranteeNote?: string; sales?: number;
}
export interface RelatedProduct { slug: string; name: string; image?: string; salePrice?: number; regularPrice: number; }
export interface BumpProduct { slug: string; name: string; shortDesc: string; salePrice?: number; regularPrice: number; image?: string; }

function lines(s: string | undefined | null): string[] {
  return (s || "").split("\n").map((x) => x.trim()).filter(Boolean);
}

const Check = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" fill="currentColor">
    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.7-9.3a1 1 0 00-1.4-1.4L9 10.6 7.7 9.3a1 1 0 10-1.4 1.4l2 2a1 1 0 001.4 0l4-4z" clipRule="evenodd" />
  </svg>
);
const Shield = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 text-amber-400" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
  </svg>
);
const Bolt = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 text-amber-400" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
  </svg>
);
const Infinity = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 text-amber-400" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path strokeLinecap="round" d="M6 12c0-2 1.5-3.5 3.5-3.5S13 10 13 12s1.5 3.5 3.5 3.5S20 14 20 12s-1.5-3.5-3.5-3.5S13 10 13 12s-1.5 3.5-3.5 3.5S6 14 6 12z" />
  </svg>
);
const Refresh = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 text-amber-400" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 12a8 8 0 0114-5.3M20 12a8 8 0 01-14 5.3M18 3v4h-4M6 21v-4h4" />
  </svg>
);

export function ProductDetailClient({ slug, product: initialProduct, related: initialRelated, bump: initialBump }: {
  slug: string;
  product?: DetailProduct;
  related?: RelatedProduct[];
  bump?: BumpProduct | null;
}) {
  const { fmt } = useCurrency();
  const { coins } = useStore();
  const [product, setProduct] = useState<DetailProduct | null>(initialProduct ?? null);
  const [related, setRelated] = useState<RelatedProduct[]>(initialRelated ?? []);
  const [bump, setBump] = useState<BumpProduct | null>(initialBump ?? null);
  const [loading, setLoading] = useState(!initialProduct);
  const [showCheckout, setShowCheckout] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [selImg, setSelImg] = useState(0);
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  useEffect(() => {
    if (initialProduct) return;
    let cancelled = false;
    fetch(`/api/store/products/${slug}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => { if (!cancelled) { setProduct(d.product); setRelated(d.related || []); setBump(d.bump); } })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [slug]);

  if (loading) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-20">
        <div className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-3 aspect-[4/3] shimmer rounded-3xl" />
          <div className="lg:col-span-2 space-y-4">
            <div className="h-10 w-3/4 shimmer rounded-xl" />
            <div className="h-5 w-full shimmer rounded-xl" />
            <div className="h-5 w-2/3 shimmer rounded-xl" />
            <div className="h-32 shimmer rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-32 text-center">
        <h1 className="text-4xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>Product not found</h1>
        <p className="mt-3 text-white/60">This product may have been moved or unpublished.</p>
        <Link href="/" className="mt-8 inline-block rounded-xl bg-amber-400 px-6 py-3 font-bold text-slate-900 transition hover:bg-amber-300">Back to store</Link>
      </div>
    );
  }

  const price = (product.salePrice ?? product.regularPrice) / 100;
  const regPrice = product.regularPrice / 100;
  const isAccess = product.ctaType === "access" && !!product.accessUrl;
  const ctaLabel = product.ctaLabel || (isAccess ? "Access Now" : "Buy Now");
  const hasDiscount = !!product.salePrice && product.salePrice < product.regularPrice;
  const discount = hasDiscount ? Math.round((1 - product.salePrice! / product.regularPrice) * 100) : 0;
  const gallery: string[] = (() => { try { return product.gallery ? JSON.parse(product.gallery) : []; } catch { return []; } })();
  const included = lines(product.whatsIncluded);
  const benefits = lines(product.benefits);
  const audience = lines(product.targetAudience);
  const requirements = lines(product.requirements);

  const faqs = isAccess ? [
    { q: "How do I start?", a: `Click "${ctaLabel}" — it takes you straight into the product. No payment, no checkout.` },
    { q: "Is this really free?", a: "Yes — open access is included. There is no payment step at all." },
  ] : [
    { q: "How do I receive my product?", a: `The moment your payment is confirmed, "${product.name}" appears in your account under My Account → Purchases. You can download it instantly and re-download anytime.` },
    { q: "What format is the file?", a: `Delivered as a high-quality ${product.format} file. ${product.format === "PDF" ? "It opens on any phone, tablet, or computer — and prints beautifully." : ""}` },
    { q: "Can I print multiple copies?", a: product.license || "Your license covers printing for your own household or classroom. No resale or redistribution." },
    { q: "What do I need to use it?", a: requirements.length ? requirements.join(", ") + "." : "A PDF reader and a printer if you want physical copies." },
    { q: "What if something goes wrong?", a: "Email lingauxofficial@gmail.com and a real person will reply within 12 hours. Digital products are delivered instantly and are non-refundable, but if a file is broken or doesn't match this page, we'll fix it or replace it." },
  ];

  const checkoutTotal = (product.salePrice ?? product.regularPrice) + (bump ? (bump.salePrice ?? bump.regularPrice) : 0);

  const applyCoupon = () => {
    const code = coupon.trim().toUpperCase();
    if (code === "LINGAUX100") {
      setCouponApplied(true);
      setCouponError(null);
    } else {
      setCouponError("Invalid coupon code");
    }
  };

  return (
    <>
      <main className="pb-24 lg:pb-0">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="container mx-auto max-w-6xl px-4 pt-6">
          <ol className="flex flex-wrap items-center gap-2 text-sm text-white/50">
            <li><Link href="/" className="transition hover:text-amber-300">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href={`/?category=${encodeURIComponent(product.category)}`} className="transition hover:text-amber-300">{product.category}</Link></li>
            <li aria-hidden="true">/</li>
            <li className="text-white/80">{product.name}</li>
          </ol>
        </nav>

        {/* Hero: gallery + buy card */}
        <section className="container mx-auto max-w-6xl px-4 pt-6">
          <div className="grid gap-10 lg:grid-cols-5">
            {/* Gallery */}
            <div className="lg:col-span-3">
              {(() => {
                const views = [product.image, ...gallery].filter(Boolean) as string[];
                const active = views[Math.min(selImg, views.length - 1)];
                return (
                  <>
                    <figure className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#14141d] via-[#0d0d15] to-[#06060A] shadow-2xl">
                      {active ? (
                        <img src={active} alt={`${product.name} — preview ${(Math.min(selImg, views.length - 1)) + 1}`} className="aspect-[4/3] w-full object-cover transition duration-300" />
                      ) : (
                        <div className="flex aspect-[4/3] flex-col items-center justify-center gap-4">
                          <div aria-hidden="true" className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "44px 44px" }} />
                          <span className="text-7xl font-bold tracking-wide text-amber-400/40" style={{ fontFamily: "var(--font-cormorant)" }}>{product.name.slice(0, 1)}</span>
                          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-white/30">Digital {product.format}</span>
                        </div>
                      )}
                      {hasDiscount && (
                        <span className="absolute left-4 top-4 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-900 shadow-lg">
                          SAVE {discount}%
                        </span>
                      )}
                    </figure>
                    {views.length > 1 && (
                      <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1" role="tablist" aria-label="Product images">
                        {views.map((v, i) => (
                          <button
                            key={i}
                            role="tab"
                            aria-selected={i === Math.min(selImg, views.length - 1)}
                            onClick={() => setSelImg(i)}
                            className={`shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition ${i === Math.min(selImg, views.length - 1) ? "border-amber-400" : "border-white/10 opacity-70 hover:opacity-100"}`}
                          >
                            <img src={v} alt="" className="aspect-square h-16 w-16 object-cover sm:h-20 sm:w-20" loading="lazy" />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>

            {/* Buy card */}
            <aside className="lg:col-span-2">
              <div className="lg:sticky lg:top-24">
                <div className="edge-run glass-card gold-frame rounded-3xl p-6 shadow-2xl">
                  <h1 className="text-3xl leading-tight font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>
                    {product.name}
                  </h1>
                  <p className="mt-3 text-[15px] leading-relaxed text-white/70">{product.shortDesc}</p>

                  <div className="mt-5 flex items-end gap-3">
                    {isAccess ? (
                      <span className="rounded-full border border-sky-300/30 bg-sky-400/10 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-sky-300">Open access — no payment</span>
                    ) : (
                      <>
                        <span suppressHydrationWarning className="text-4xl font-extrabold text-white">{fmt(product.salePrice ?? product.regularPrice)}</span>
                        {hasDiscount && <span suppressHydrationWarning className="pb-1 text-lg text-white/40 line-through">{fmt(product.regularPrice)}</span>}
                      </>
                    )}
                  </div>
                  {!isAccess && hasDiscount && (
                    <p suppressHydrationWarning className="mt-1 text-sm font-semibold text-emerald-400">You save {fmt(product.regularPrice - (product.salePrice ?? product.regularPrice))} — limited launch price</p>
                  )}
                  {!isAccess && product.sales != null && (
                    <p className="mt-1.5 text-xs font-semibold text-white/50">
                      {product.sales > 0 ? `${product.sales.toLocaleString("en-IN")} sold — trusted by parents and teachers` : "New release — be among the first"}
                    </p>
                  )}
                  {product.socialProofNote && (
                    <p className="mt-1.5 text-xs font-semibold text-amber-200/90">{product.socialProofNote}</p>
                  )}
                  {product.urgencyNote && (
                    <p className="mt-3 flex items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3.5 py-2.5 text-xs font-bold text-amber-200">
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="13" r="8" /><path strokeLinecap="round" d="M12 9v4l2.5 2.5M9 2h6" />
                      </svg>
                      {product.urgencyNote}
                    </p>
                  )}

                  {isAccess ? (
                    <a
                      href={product.accessUrl!}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-gold mt-5 block w-full rounded-2xl bg-amber-400 px-6 py-4 text-center text-base font-extrabold text-slate-900 shadow-[0_8px_30px_rgba(251,191,36,0.25)] transition hover:-translate-y-0.5 hover:bg-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    >
                      {ctaLabel}
                    </a>
                  ) : (
                    <button
                      onClick={() => setShowCheckout(true)}
                      className="btn-gold mt-5 w-full cursor-pointer rounded-2xl bg-amber-400 px-6 py-4 text-base font-extrabold text-slate-900 shadow-[0_8px_30px_rgba(251,191,36,0.25)] transition hover:-translate-y-0.5 hover:bg-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    >
                      {ctaLabel} — Instant Access
                    </button>
                  )}
                  {!isAccess && coins > 0 && <p className="mt-2 text-center text-xs text-amber-200/70">You have {coins} coins to use at checkout</p>}
                  {!isAccess && <p className="mt-2 text-center text-[11px] text-white/40">Instant access · No subscription · Re-download anytime</p>}

                  <ul className="mt-5 space-y-2.5 border-t border-white/10 pt-5 text-sm text-white/70">
                    {product.guaranteeNote && (
                      <li className="flex items-start gap-2.5 font-semibold text-amber-200"><Shield /><span>{product.guaranteeNote}</span></li>
                    )}
                    <li className="flex items-center gap-2.5"><Bolt /><span>Instant delivery — download in seconds</span></li>
                    <li className="flex items-center gap-2.5"><Shield /><span>Secure checkout via trusted gateways</span></li>
                    <li className="flex items-center gap-2.5"><Infinity /><span>Pay once, own it forever</span></li>
                    <li className="flex items-center gap-2.5"><Refresh /><span>Real support — replies within 12 hours</span></li>
                  </ul>

                  <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-wider text-white/50">
                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{product.format}</span>
                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{product.category}</span>
                    {product.subcategory && <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{product.subcategory}</span>}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* Trust strip */}
        <section className="container mx-auto max-w-6xl px-4 pt-14">
          <div className="edge-run slow delay-2 grid grid-cols-2 gap-3 rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:grid-cols-4">
            {[
              { icon: <Bolt />, label: "Instant delivery", sub: "No waiting, no shipping" },
              { icon: <Shield />, label: "Secure payment", sub: "Encrypted checkout" },
              { icon: <Infinity />, label: "Lifetime access", sub: "Re-download anytime" },
              { icon: <Refresh />, label: "Real support", sub: "Replies within 12 hours" },
            ].map((t) => (
              <div key={t.label} className="flex items-center gap-3 rounded-2xl px-3 py-2">
                {t.icon}
                <div>
                  <p className="text-sm font-bold text-white">{t.label}</p>
                  <p className="text-xs text-white/50">{t.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* What's inside */}
        {included.length > 0 && (
          <section className="container mx-auto max-w-6xl px-4 pt-16">
            <h2 className="text-3xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>What's inside</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {included.map((item, i) => (
                <div key={i} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <Check />
                  <p className="text-[15px] leading-relaxed text-white/80">{item}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Benefits + audience */}
        {(benefits.length > 0 || audience.length > 0) && (
          <section className="container mx-auto max-w-6xl px-4 pt-16">
            <div className="grid gap-8 lg:grid-cols-2">
              {benefits.length > 0 && (
                <div className="glass-card rounded-3xl p-6">
                  <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>Why you'll love it</h2>
                  <ul className="mt-4 space-y-3">
                    {benefits.map((b, i) => (
                      <li key={i} className="flex items-start gap-3 text-[15px] text-white/75"><Check /><span className="leading-relaxed">{b}</span></li>
                    ))}
                  </ul>
                </div>
              )}
              {audience.length > 0 && (
                <div className="glass-card rounded-3xl p-6">
                  <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>Perfect for</h2>
                  <ul className="mt-4 space-y-3">
                    {audience.map((a, i) => (
                      <li key={i} className="flex items-start gap-3 text-[15px] text-white/75"><Check /><span className="leading-relaxed">{a}</span></li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Full description */}
        {product.fullDesc && (
          <section className="container mx-auto max-w-6xl px-4 pt-16">
            <div className="edge-run slow rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8">
              <h2 className="text-3xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>About this product</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-white/75">{product.fullDesc}</p>
            </div>
          </section>
        )}

        {/* License & requirements */}
        <section className="container mx-auto max-w-6xl px-4 pt-16">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-amber-300">License</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-white/70">{product.license || "Personal use license."}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-amber-300">Requirements</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-white/70">{requirements.length ? requirements.join(" · ") : "Any modern device with a PDF reader."}</p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="container mx-auto max-w-3xl px-4 pt-16">
          <h2 className="text-center text-3xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>Questions, answered</h2>
          <div className="mt-8 space-y-3">
            {faqs.map((f, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="font-semibold text-white">{f.q}</span>
                  <span aria-hidden="true" className={`text-xl text-amber-400 transition-transform ${openFaq === i ? "rotate-45" : ""}`}>+</span>
                </button>
                {openFaq === i && <p className="px-5 pb-5 text-[15px] leading-relaxed text-white/65">{f.a}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* Related */}
        {related.length > 0 && (
          <section className="container mx-auto max-w-6xl px-4 pt-16">
            <h2 className="text-3xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>You may also like</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r) => (
                <Link key={r.slug} href={`/store/products/${r.slug}`} className="group glass-card overflow-hidden rounded-2xl transition hover:-translate-y-1 hover:border-amber-300/30">
                  {r.image ? (
                    <img src={r.image} alt={r.name} className="aspect-video w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-[#14141d] to-[#06060A]">
                      <span className="text-3xl font-bold text-amber-400/30" style={{ fontFamily: "var(--font-cormorant)" }}>{r.name.slice(0, 1)}</span>
                    </div>
                  )}
                  <div className="p-4">
                    <p className="line-clamp-2 font-semibold text-white group-hover:text-amber-300">{r.name}</p>
                    <p suppressHydrationWarning className="mt-1 text-sm text-white/60">{fmt(r.salePrice ?? r.regularPrice)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Final CTA */}
        <section className="container mx-auto max-w-6xl px-4 py-20">
          <div className="relative overflow-hidden gold-frame rounded-3xl bg-gradient-to-br from-amber-400/10 via-[#0d0d15] to-[#06060A] p-10 text-center">
            <div aria-hidden="true" className="absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-amber-400/10 blur-3xl" />
            <h2 className="text-4xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>{isAccess ? "Start using it right now" : "Get instant access today"}</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/65">{isAccess ? "No payment, no signup wall — the button takes you straight in." : "One payment. Lifetime access. Download immediately after checkout."}</p>
            {!isAccess && couponApplied && (
              <div className="mt-3 flex items-center justify-center rounded-xl bg-emerald-500/10 p-3 border border-emerald-500/20">
                <span className="text-xs font-bold text-emerald-400">Coupon applied</span>
                <span className="text-xs font-bold text-white">100% OFF — FREE</span>
              </div>
            )}
            {!isAccess && !couponApplied && (
              <label className="mt-3 block">
                <span className="text-xs font-bold uppercase tracking-wider text-white/50">Coupon code</span>
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    type="text"
                    value={coupon}
                    onChange={(e) => { setCoupon(e.target.value.toUpperCase()); if (couponError) setCouponError(null); }}
                    placeholder="LINGAUX100"
                    autoComplete="off"
                    className="flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-amber-300/40"
                  />
                  <button
                    onClick={applyCoupon}
                    disabled={couponApplied}
                    className="cursor-pointer rounded-xl bg-amber-400 px-3.5 py-3 text-sm font-extrabold text-slate-900 transition hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="mt-1 text-xs text-red-300">{couponError}</p>}
              </label>
            )}
            {isAccess ? (
              <a
                href={product.accessUrl!}
                target="_blank"
                rel="noreferrer"
                className="btn-gold mt-6 inline-block rounded-2xl bg-amber-400 px-10 py-4 text-base font-extrabold text-slate-900 shadow-[0_8px_30px_rgba(251,191,36,0.3)] transition hover:-translate-y-0.5 hover:bg-amber-300"
              >
                {ctaLabel}
              </a>
            ) : (
              <button
                onClick={() => setShowCheckout(true)}
                className="btn-gold mt-6 cursor-pointer rounded-2xl bg-amber-400 px-10 py-4 text-base font-extrabold text-slate-900 shadow-[0_8px_30px_rgba(251,191,36,0.3)] transition hover:-translate-y-0.5 hover:bg-amber-300"
              >
                {ctaLabel} — {fmt(product.salePrice ?? product.regularPrice)}
              </button>
            )}
          </div>
        </section>

        <Footer />
      </main>

      {/* Mobile sticky buy bar */}
      <div className="buybar fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#06060A]/95 p-3 backdrop-blur-xl lg:hidden">
        <div className="container mx-auto flex max-w-6xl items-center gap-3">
          {isAccess ? (
            <a
              href={product.accessUrl!}
              target="_blank"
              rel="noreferrer"
              className="flex-1 rounded-xl bg-amber-400 py-3 text-center text-sm font-extrabold text-slate-900 transition hover:bg-amber-300"
            >
              {ctaLabel}
            </a>
          ) : (
            <>
              <div className="shrink-0">
                <p suppressHydrationWarning className="text-xl font-extrabold text-white">{fmt(product.salePrice ?? product.regularPrice)}</p>
                {hasDiscount && <p suppressHydrationWarning className="text-xs text-white/40 line-through">{fmt(product.regularPrice)}</p>}
              </div>
              <button
                onClick={() => setShowCheckout(true)}
                className="flex-1 cursor-pointer rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-slate-900 transition hover:bg-amber-300"
              >
                {ctaLabel} — Instant Download
              </button>
            </>
          )}
        </div>
      </div>

      {showCheckout && product && (
  <CheckoutModal
    product={{ ...product, fullDesc: product.fullDesc, whatsIncluded: product.whatsIncluded } as any}
    open={showCheckout}
    onClose={() => setShowCheckout(false)}
    coins={coins}
    bump={bump as any}
    totalPaise={checkoutTotal}
    initialCoupon={couponApplied ? "LINGAUX100" : undefined}
  />
      )}
    </>
  );
}