import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip static files, API routes, and assets
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // Read cookies
  const accessToken = request.cookies.get("access_token")?.value || null;
  const role = request.cookies.get("role")?.value || "user";
  const isAuthenticated = Boolean(accessToken);

  const isPublicRoute = [
    "/",
    "/auth",
    "/auth/forgot",
    "/auth/update-password",
    "/auth/callback",
  ].includes(pathname);

  // 1. Unauthenticated users trying to access protected routes
  if (!isAuthenticated && !isPublicRoute) {
    return NextResponse.redirect(new URL("/auth", request.url));
  }

  // 2. Authenticated users accessing public pages
  if (isAuthenticated && ["/", "/auth"].includes(pathname)) {
    const redirectTo =
      role === "admin" ? "/dashboard/admin" : "/dashboard/user";
    return NextResponse.redirect(new URL(redirectTo, request.url));
  }

  // 3. Generic /dashboard redirect
  if (isAuthenticated && pathname === "/dashboard") {
    const redirectTo =
      role === "admin" ? "/dashboard/admin" : "/dashboard/user";
    return NextResponse.redirect(new URL(redirectTo, request.url));
  }

  // 4. Role-based route blocking
  if (pathname.startsWith("/dashboard/admin") && role !== "admin") {
    return NextResponse.redirect(new URL("/dashboard/user", request.url));
  }

  if (pathname.startsWith("/dashboard/user") && role !== "user") {
    return NextResponse.redirect(new URL("/dashboard/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*|api).*)"],
};
