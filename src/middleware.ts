import { NextResponse, type NextRequest } from "next/server";

// Currency detection: Vercel provides x-vercel-ip-country on every request.
// IN -> INR, everyone else -> USD. Stored in a cookie so client components
// render prices consistently without extra round-trips.
function detectCurrency(req: NextRequest): "INR" | "USD" {
  const existing = req.cookies.get("currency")?.value;
  if (existing === "INR" || existing === "USD") return existing;
  const country = (req.headers.get("x-vercel-ip-country") || "").toUpperCase();
  return country === "IN" ? "INR" : "USD";
}

function withCurrency(res: NextResponse, currency: "INR" | "USD") {
  res.cookies.set("currency", currency, {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    path: "/",
  });
  return res;
}

export function middleware(req: NextRequest) {
  const country = (req.headers.get("x-vercel-ip-country") || "").toUpperCase();
  const alreadySet = !!req.cookies.get("currency")?.value;
  let res: NextResponse;

  const { pathname, origin } = req.nextUrl;
  const protectedPaths = ["/dashboard", "/studio", "/reviews", "/practice", "/community", "/messages", "/profile", "/settings", "/billing", "/referrals"];
  const isProtected = protectedPaths.some((p) => pathname === p || pathname.startsWith(p + "/"));

  if (isProtected) {
    // Fast-path redirect for anonymous users. Full JWT verification happens
    // server-side in every API/page via auth(); these routes have no pages.
    const hasSessionCookie = !!req.cookies.get("next-auth.session-token") || !!req.cookies.get("__Secure-next-auth.session-token");
    if (!hasSessionCookie) {
      const url = new URL("/signin", origin);
      url.searchParams.set("callbackUrl", pathname);
      url.searchParams.set("mode", "signin");
      res = NextResponse.redirect(url);
      return alreadySet || !country ? res : withCurrency(res, country === "IN" ? "INR" : "USD");
    }
    res = NextResponse.next();
  } else {
    res = NextResponse.next();
  }

  // No geo header (local dev) -> skip the cookie; the client falls back to timezone.
  return alreadySet || !country ? res : withCurrency(res, country === "IN" ? "INR" : "USD");
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand|api/webhooks).*)"],
};