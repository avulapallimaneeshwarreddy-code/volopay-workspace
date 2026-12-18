import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * Auth gate. Pages: unauthenticated visits redirect to /login. API routes enforce auth themselves
 * (401 envelope from getAuthContext callers); in supabase mode the proxy still refreshes the session
 * so rotated tokens reach both the route handler and the browser.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // A sign-in link that lands on "/" with a code (when the auth Site URL is the app root) is completed here.
  if (pathname === "/" && req.nextUrl.searchParams.get("code")) {
    return NextResponse.redirect(
      new URL(`/auth/callback?code=${encodeURIComponent(req.nextUrl.searchParams.get("code")!)}`, req.url),
    );
  }
  const isApi = pathname.startsWith("/api");
  if (process.env.AUTH_MODE === "fixture") {
    if (isApi || pathname === "/login" || pathname.startsWith("/auth/") || req.cookies.get("fixture_user")?.value)
      return NextResponse.next();
    return NextResponse.redirect(new URL("/login", req.url));
  }

  let res = NextResponse.next({ request: req });
  if (!hasAuthCookie(req)) return isApi || pathname === "/login" || pathname.startsWith("/auth/") ? res : toLogin(req);

  const supabase = createServerClient(supabaseUrl(), supabaseAnonKey(), {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  // getClaims verifies the JWT (and refreshes it when expired) before we trust the cookie.
  const { data } = await supabase.auth.getClaims();
  if (data?.claims || isApi || pathname === "/login" || pathname.startsWith("/auth/")) return res;
  return toLogin(req);
}

function toLogin(req: NextRequest) {
  return NextResponse.redirect(new URL("/login", req.url));
}

/** Session cookie is `sb-<project-ref>-auth-token`, or `.0`, `.1`, ... chunks when large. Excludes code-verifier cookies. */
const AUTH_COOKIE = /^sb-[^.]+-auth-token(\.\d+)?$/;
function hasAuthCookie(req: NextRequest): boolean {
  return req.cookies.getAll().some((c) => AUTH_COOKIE.test(c.name) && c.value);
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
