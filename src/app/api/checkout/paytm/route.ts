// Legacy checkout disabled. LINGAUX accepts new payments only via PayU (IN)
// and PayPal (international). Existing provider webhooks are left intact for
// historical reconciliation; they must never initiate new charges.
import { NextResponse } from "next/server";
export async function POST(){
  return NextResponse.json({error:"This checkout provider is retired. Use PayU or PayPal.",code:"PROVIDER_RETIRED"},{status:410});
}
