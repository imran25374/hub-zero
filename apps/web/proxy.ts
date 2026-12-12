import { NextResponse, type NextRequest } from "next/server";

import { createUserClient } from "@workspace/lib/supabase/user";

import { domainForHub, hubForDomain } from "@/lib/hub-domains";

const PLANNER_SIGN_IN = "/planner/sign-in";
const PRODUCT_SIGN_IN = "/sign-in";
/** Product pages that need a signed-in person. */
const ACCOUNT_PAGES = ["/edit", "/start"];

/**
 * Runs only on the paths in `config.matcher` below; every other page of the
 * site is served without it.
 *
 * - /planner: refreshes the Supabase session and keeps the planner private.
 * - The LinkHub product (/u/<username>, /sign-in, /start, /edit): absent on a
 *   hub's own domain (imransyednaqvi.com shows only Hub Zero); /u/<username>
 *   for a hub with its own domain redirects there in production; /start and
 *   /edit need a session, which is refreshed here like the planner's.
 */
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/planner" || path.startsWith("/planner/")) {
    return guard(request, PLANNER_SIGN_IN, "/planner", path === PLANNER_SIGN_IN);
  }

  // The product's pages don't exist on a hub's own domain.
  if (hubForDomain(request.headers.get("host"))) {
    return NextResponse.rewrite(new URL("/__not-here", request.url));
  }

  if (path === "/u" || path.startsWith("/u/")) {
    const [, , username, ...rest] = path.split("/");
    const domain = username ? domainForHub(username) : undefined;
    if (domain && process.env.VERCEL_ENV === "production") {
      const target = new URL(`https://${domain}/${rest.join("/")}`);
      target.search = request.nextUrl.search;
      return NextResponse.redirect(target, 308);
    }
    return NextResponse.next();
  }

  const needsAccount = ACCOUNT_PAGES.some((page) => path === page || path.startsWith(`${page}/`));
  if (needsAccount || path === PRODUCT_SIGN_IN) {
    return guard(request, PRODUCT_SIGN_IN, "/edit", path === PRODUCT_SIGN_IN);
  }
  return NextResponse.next();
}

/**
 * Refreshes the session (pages cannot write cookies, so an expiring session is
 * renewed here) and keeps signed-in pages private: anyone signed out goes to
 * the sign-in page, anyone signed in who opens the sign-in page goes home.
 */
async function guard(request: NextRequest, signIn: string, home: string, onSignIn: boolean) {
  let response = NextResponse.next({ request });

  const supabase = createUserClient({
    getAll: () => request.cookies.getAll(),
    setAll(cookies, headers) {
      for (const { name, value } of cookies) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const { name, value, options } of cookies) response.cookies.set(name, value, options);
      for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  if (signedIn === onSignIn) {
    const target = new URL(signedIn ? home : signIn, request.url);
    const redirect = NextResponse.redirect(target);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/planner", "/planner/:path*", "/u", "/u/:path*", "/sign-in", "/start", "/start/:path*", "/edit", "/edit/:path*"],
};
