export const dynamic="force-dynamic";
import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";

// Public catalog reads must not mutate data. Earlier GET ran multiple upserts
// on every request, unnecessarily increasing database connections and writes.
export async function GET(){
  try{
    const products=await prisma.product.findMany({
      where:{isActive:true,slug:{notIn:["lifetime","coach-30m","pdf-print"]}},
      orderBy:{price:"asc"},
    });
    return NextResponse.json({products},{
      headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=300"}
    });
  }catch{
    return NextResponse.json({error:"Catalog temporarily unavailable."},{status:503});
  }
}
