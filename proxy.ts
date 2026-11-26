import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/jwt";

export async function proxy(request: NextRequest) {
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (request.nextUrl.pathname.startsWith("/admin") && session.role !== "ADMIN") {
    // Yönlendirme yerine rewrite: adres değişmez, 403 sayfası gerçek 403 durum koduyla döner.
    return NextResponse.rewrite(new URL("/forbidden", request.url), { status: 403 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/books/:path*", "/profile/:path*", "/admin/:path*"],
};
