import type { Metadata } from "next";
import { Space_Grotesk, Cormorant, Montserrat, Geist_Mono } from "next/font/google";
import "./globals.css";

const grotesk = Space_Grotesk({
  variable: "--font-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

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

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://lingaux.online"),
  title: {
    default: "LINGAUX — Educational Digital Products",
    template: "%s | LINGAUX"
  },
  description: "Download printable worksheets, learning apps, and educational digital products for kids. Instant downloads, no subscription required.",
  keywords: ["digital products", "printable worksheets", "kids learning", "educational worksheets", "instant download", "lingaux"],
  manifest: "/manifest.json",
  icons: { icon: "/brand/lingaux-logo.png", apple: "/brand/lingaux-logo.png" },
  openGraph: {
    title: "LINGAUX — Educational Digital Products",
    description: "Printable worksheets, learning apps, and digital products for kids. Instant downloads.",
    type: "website",
    images: ["/brand/lingaux-logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "LINGAUX — Educational Digital Products",
    description: "Printable worksheets, learning apps, and digital products for kids. Instant downloads.",
    images: ["/brand/lingaux-logo.png"]
  }
};

import { Providers } from "@/components/providers";
import Chatbot from "@/components/Chatbot";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${grotesk.variable} ${cormorant.variable} ${montserrat.variable} ${geistMono.variable} dark h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#0B0B0F] text-white selection:bg-[#8B5CF6]/30 selection:text-white">
        <Providers>{children}<Chatbot/></Providers>
      </body>
    </html>
  );
}
