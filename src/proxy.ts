import { NextResponse, type NextRequest } from "next/server";

/** Redirect unauthenticated page visits to /login. API routes enforce auth themselves (401 envelope). */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api") || pathname === "/login") return NextResponse.next();
  const fixture = process.env.AUTH_MODE === "fixture";
  const authed = fixture
    ? Boolean(req.cookies.get("fixture_user")?.value)
    : req.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  if (authed) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
