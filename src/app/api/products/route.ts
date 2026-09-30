export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PLAN_ENTITLEMENTS, PLAN_PRICING } from "@/lib/plans";

const CATALOG = [
  {
    name:"LINGAUX Plus Monthly",
    slug:"plus-monthly",
    description:`${PLAN_ENTITLEMENTS.plus.tripleScansPerMonth} Triple Scans/month + ${Math.floor(PLAN_ENTITLEMENTS.plus.peerSecondsPerDay! / 60)} min/day peer practice`,
    price:PLAN_PRICING.plus.monthly.INR * 100,
    currency:"INR",
  },
  {
    name:"LINGAUX Plus Annual",
    slug:"plus-annual",
    description:"Plus for one year",
    price:PLAN_PRICING.plus.annual.INR * 100,
    currency:"INR",
  },
  {
    name:"LINGAUX Pro Monthly",
    slug:"pro-monthly",
    description:`${PLAN_ENTITLEMENTS.pro.tripleScansPerMonth} Triple Scans/month + full Academy + peer chat`,
    price:PLAN_PRICING.pro.monthly.INR * 100,
    currency:"INR",
  },
  {
    name:"LINGAUX Pro Annual",
    slug:"pro-annual",
    description:"Pro for one year",
    price:PLAN_PRICING.pro.annual.INR * 100,
    currency:"INR",
  },
  {
    name:"LINGAUX Pro Max Monthly",
    slug:"pro-max-monthly",
    description:`${PLAN_ENTITLEMENTS.pro_max.tripleScansPerMonth} Triple Scans/month + highest usage allowance`,
    price:PLAN_PRICING.pro_max.monthly.INR * 100,
    currency:"INR",
  },
  {
    name:"LINGAUX Pro Max Annual",
    slug:"pro-max-annual",
    description:"Pro Max for one year",
    price:PLAN_PRICING.pro_max.annual.INR * 100,
    currency:"INR",
  },
  {
    name:"LINGAUX Pro Lifetime",
    slug:"pro-lifetime",
    description:"Permanent Pro-level access under fair-use limits",
    price:PLAN_PRICING.lifetime.lifetime.INR * 100,
    currency:"INR",
  },
  { name:"1:1 Coach Session (30m)", slug:"coach-30m", description:"Live feedback with coach", price:99900, currency:"INR" },
  { name:"Game Plan PDF Print", slug:"pdf-print", description:"Your 30-day plan printed", price:49900, currency:"INR" },
] as const;

export async function GET() {
  await prisma.$transaction(
    CATALOG.map((p) =>
      prisma.product.upsert({
        where:{ slug:p.slug },
        update:{ name:p.name, description:p.description, price:p.price, currency:p.currency, isActive:true },
        create:{ ...p, isActive:true },
      })
    )
  );

  // Disable the legacy generic Lifetime SKU so checkout has one canonical path.
  await prisma.product.updateMany({
    where:{ slug:{ in:["lifetime"] } },
    data:{ isActive:false },
  });

  const products = await prisma.product.findMany({ where:{ isActive:true }, orderBy:{ price:"asc" } });
  return NextResponse.json({ products });
}
