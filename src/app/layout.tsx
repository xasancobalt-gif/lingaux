import type { Metadata } from "next";
import { Cormorant, Montserrat } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400","500","600","700"],
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["300","400","500","600","700","800"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://lingaux.online"),
  title: {
    default: "Printable Worksheets for Kids & Learning Bundles | LINGAUX",
    template: "%s | LINGAUX"
  },
  description: "Premium printable worksheets for kids plus our AI communication academy. Instant download, one payment, lifetime access — no subscriptions.",
  keywords: ["printable worksheets for kids", "preschool worksheets", "educational worksheets", "worksheet bundles", "alphabet phonics worksheets", "AI communication course for kids", "instant download worksheets", "lingaux"],
  alternates: { canonical: "/" },
  manifest: "/manifest.json",
  icons: { icon: "/brand/lingaux-logo.png", apple: "/brand/lingaux-logo.png" },
  openGraph: {
    title: "Printable Worksheets for Kids & Learning Bundles | LINGAUX",
    description: "Premium printable worksheets for kids plus our AI communication academy. Instant download, one payment, lifetime access.",
    url: "https://lingaux.online",
    siteName: "LINGAUX",
    type: "website",
    images: ["/brand/lingaux-logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Printable Worksheets for Kids & Learning Bundles | LINGAUX",
    description: "Premium printable worksheets for kids plus our AI communication academy. Instant download, one payment, lifetime access.",
    images: ["/brand/lingaux-logo.png"]
  }
};

import { Providers } from "@/components/providers";
import Chatbot from "@/components/Chatbot";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${montserrat.variable} dark h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#06060A] text-white selection:bg-[#A16207]/30 selection:text-white">
        <Providers>{children}<Chatbot/></Providers>
      </body>
    </html>
  );
}
