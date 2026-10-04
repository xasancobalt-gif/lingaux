import type { Metadata } from "next";
import { Cormorant, Montserrat, Geist_Mono } from "next/font/google";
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

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://lingaux.online"),
  title: {
    default: "LINGAUX — Adaptive Communication Training",
    template: "%s | LINGAUX"
  },
  description: "Train communication with evidence. Record yourself, discover your highest-impact weakness, practice it, and measure real improvement over time.",
  keywords: ["communication training", "speaking coach", "AI communication coach", "public speaking", "interview practice", "communication skills", "lingaux"],
  manifest: "/manifest.json",
  icons: { icon: "/brand/lingaux-logo.png", apple: "/brand/lingaux-logo.png" },
  openGraph: {
    title: "LINGAUX — Diagnose. Train. Prove Improvement.",
    description: "A personal training system for communication. Record, diagnose your priority weakness, train it, and measure what changed.",
    type: "website",
    images: ["/brand/lingaux-logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "LINGAUX — Adaptive Communication Training",
    description: "Diagnose your communication. Train one priority weakness. Measure the improvement.",
    images: ["/brand/lingaux-logo.png"]
  }
};

import { Providers } from "@/components/providers";
import Chatbot from "@/components/Chatbot";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${montserrat.variable} ${geistMono.variable} dark h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#06060A] text-white selection:bg-[#A16207]/30 selection:text-white">
        <Providers>{children}<Chatbot/></Providers>
      </body>
    </html>
  );
}
