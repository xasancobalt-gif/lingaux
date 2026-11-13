import { prisma } from "@/lib/prisma";
import { StoreProvider } from "@/components/StoreProvider";
import { Storefront } from "@/components/Marketplace/Storefront";

// Incremental Static Regeneration: page regenerated every 60 seconds.
export const revalidate = 60;

export default async function HomePage() {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { status: "published" },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 12,
      select: {
        id: true, slug: true, name: true, shortDesc: true, category: true, subcategory: true,
        image: true, regularPrice: true, salePrice: true, format: true, featured: true, createdAt: true, status: true,
        ctaType: true, ctaLabel: true,
      },
    }),
    prisma.product.groupBy({ by: ["category"], where: { status: "published" }, _count: { _all: true } }).catch(() => [] as any[]),
  ]);

  const initialProducts = products.map((p) => ({
    id: p.id, slug: p.slug, name: p.name, shortDesc: p.shortDesc, category: p.category,
    image: p.image ?? undefined, regularPrice: p.regularPrice, salePrice: p.salePrice ?? undefined,
    format: p.format, featured: p.featured, createdAt: p.createdAt as unknown as string,
    status: p.status, ctaType: p.ctaType ?? undefined, ctaLabel: p.ctaLabel ?? undefined,
    sales: 0,
  }));
  const initialCategories = (categories as any[]).map((c) => ({ category: c.category, count: c.count ?? 0 }));

  // JSON-LD: Organization + WebSite + catalog of published products (skill: seo-audit)
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://lingaux.online/#org",
        name: "LINGAUX",
        url: "https://lingaux.online",
        logo: "https://lingaux.online/brand/lingaux-logo.png",
      },
      {
        "@type": "WebSite",
        "@id": "https://lingaux.online/#site",
        name: "LINGAUX",
        url: "https://lingaux.online",
        publisher: { "@id": "https://lingaux.online/#org" },
      },
      {
        "@type": "ItemList",
        name: "Printable worksheets & learning bundles",
        itemListElement: initialProducts
          .filter((p) => (p.salePrice ?? p.regularPrice) > 0)
          .slice(0, 8)
          .map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: `https://lingaux.online/store/products/${p.slug}`,
            name: p.name,
            image: p.image ? p.image : undefined,
            item: {
              "@type": "Product",
              name: p.name,
              description: p.shortDesc || undefined,
              image: p.image ? p.image : undefined,
              category: p.category,
              brand: { "@id": "https://lingaux.online/#org" },
              offers: {
                "@type": "Offer",
                price: p.salePrice ?? p.regularPrice,
                priceCurrency: "INR",
                availability: "https://schema.org/InStock",
                url: `https://lingaux.online/store/products/${p.slug}`,
              },
            },
          })),
      },
    ],
  };

  return (
    <StoreProvider initialProducts={initialProducts} initialCategories={initialCategories}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Storefront />
    </StoreProvider>
  );
}