import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./lib/sessionToken";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const isProd = process.env.NODE_ENV === "production";

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  isProd
    ? "script-src 'self' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

function withSecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(self), microphone=(self), geolocation=()"
  );
  res.headers.set("X-DNS-Prefetch-Control", "off");
  res.headers.set("Content-Security-Policy", CONTENT_SECURITY_POLICY);
  if (process.env.NODE_ENV === "production") {
    res.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }
  return res;
}

function isCrossSiteRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const expectedHost =
    request.headers.get("x-forwarded-host") || request.headers.get("host");

  if (origin) {
    const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (allowedOrigins.includes(origin)) {
      return false;
    }

    if (!expectedHost) return false;
    try {
      return new URL(origin).host !== expectedHost;
    } catch {
      return true;
    }
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return true;
  }

  return false;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api")) {
    if (MUTATING_METHODS.has(request.method) && isCrossSiteRequest(request)) {
      return withSecurityHeaders(
        NextResponse.json(
          { error: "Cross-origin state-changing request blocked." },
          { status: 403 }
        )
      );
    }
    return withSecurityHeaders(NextResponse.next());
  }

  // Public landing page (/ and /welcome), auth page, and static Next assets
  if (
    pathname === "/" ||
    pathname.startsWith("/welcome") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico"
  ) {
    return withSecurityHeaders(NextResponse.next());
  }

  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const validSessionId = verifySessionToken(rawCookie);
  if (!validSessionId) {
    const isPrefetch =
      request.headers.get("next-router-prefetch") === "1" ||
      request.headers.get("purpose") === "prefetch";
    if (isPrefetch) {
      const prefetchRes = new NextResponse(null, { status: 401 });
      prefetchRes.headers.set(
        "Cache-Control",
        "no-store, private, must-revalidate"
      );
      prefetchRes.headers.set("Vary", "Cookie");
      return withSecurityHeaders(prefetchRes);
    }

    const url = new URL("/auth", request.url);
    const res = NextResponse.redirect(url);
    res.headers.set("Cache-Control", "no-store, private, must-revalidate");
    res.headers.set("Vary", "Cookie");
    if (rawCookie) {
      res.cookies.delete(SESSION_COOKIE_NAME);
    }
    return withSecurityHeaders(res);
  }

  const res = NextResponse.next();
  res.headers.set("Cache-Control", "no-store, private, must-revalidate");
  res.headers.set("Vary", "Cookie");
  return withSecurityHeaders(res);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
