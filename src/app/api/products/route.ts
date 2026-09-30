export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const CATALOG = [
  { name: "LINGAUX Plus Monthly", slug: "plus-monthly", description: "8 Triple Scans/month + 15 min/day peer practice", price: 14900, currency: "INR" },
  { name: "LINGAUX Plus Annual", slug: "plus-annual", description: "Plus for one year", price: 119900, currency: "INR" },
  { name: "LINGAUX Pro Monthly", slug: "pro-monthly", description: "30 Triple Scans/month + full Academy + peer chat", price: 29900, currency: "INR" },
  { name: "LINGAUX Pro Annual", slug: "pro-annual", description: "Pro for one year", price: 239900, currency: "INR" },
  { name: "LINGAUX Pro Max Monthly", slug: "pro-max-monthly", description: "90 Triple Scans/month + highest scan allowance", price: 49900, currency: "INR" },
  { name: "LINGAUX Pro Max Annual", slug: "pro-max-annual", description: "Pro Max for one year", price: 399900, currency: "INR" },
  { name: "LINGAUX Pro Lifetime", slug: "pro-lifetime", description: "Permanent Pro-level access under fair-use limits", price: 599900, currency: "INR" },
  { name: "1:1 Coach Session (30m)", slug: "coach-30m", description: "Live feedback with coach", price: 99900, currency: "INR" },
  { name: "Game Plan PDF Print", slug: "pdf-print", description: "Your 30-day plan printed", price: 49900, currency: "INR" },
] as const;

export async function GET() {
  // Self-heal named SKUs so an existing database cannot keep serving retired prices.
  await prisma.$transaction(
    CATALOG.map((p) =>
      prisma.product.upsert({
        where: { slug: p.slug },
        update: { name: p.name, description: p.description, price: p.price, currency: p.currency, isActive: true },
        create: { ...p, isActive: true },
      })
    )
  );

  // Retire legacy subscription SKUs if they still exist.
  await prisma.product.updateMany({
    where: { slug: { in: ["lifetime"] } },
    data: { isActive: false },
  });

  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { price: "asc" },
  });
  return NextResponse.json({ products });
}
