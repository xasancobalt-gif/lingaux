import { StoreProvider } from "@/components/StoreProvider";
import { ProductList } from "@/components/Store/ProductList";

export const metadata = {
  title: "Shop Worksheets - LINGAUX Digital Products",
  description: "Printable educational worksheets for kids ages 3-8. Math, reading, writing, and activities. Instant PDF download.",
};

export default function StorePage() {
  return (
    <StoreProvider>
      <main className="min-h-screen bg-gradient-to-b from-[#06060A] to-[#0A0A0F] text-white">
        <div className="container mx-auto px-4 py-12">
          <header className="mb-8 text-center">
            <h1 className="mb-4 text-4xl font-bold text-white">Digital Worksheets</h1>
            <p className="text-lg text-amber-200/80">Print-at-home learning for kids ages 3-8</p>
          </header>

          <ProductList />
        </div>
      </main>
    </StoreProvider>
  );
}