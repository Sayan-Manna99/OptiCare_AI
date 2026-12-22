import { NextRequest, NextResponse } from "next/server";

// Fast first-pass cookie check; cryptographic + DB session & RBAC enforcement
// happens server-side in layouts, server actions, and API routes.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-invoke-path", pathname);

  const protectedRoutes = [
    "/dashboard",
    "/scan",
    "/result",
    "/patient-portal",
    "/consultations",
    "/notifications",
  ];
  const isProtectedRoute = protectedRoutes.some((r) => pathname.startsWith(r));

  const sessionCookie =
    request.cookies.get("better-auth.session_token") ??
    request.cookies.get("__Secure-better-auth.session_token");
  const hasSessionCookie = !!sessionCookie;

  if (!hasSessionCookie && isProtectedRoute) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
