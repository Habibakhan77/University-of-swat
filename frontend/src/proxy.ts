import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

/** Short addresses for printed material and the homepage finder; the query string (filters) is kept. */
const SHORT_PATHS: Record<string, string> = { "/programs": "/academics/programs" };

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const urdu = pathname === "/ur" || pathname.startsWith("/ur/");
  const target = SHORT_PATHS[urdu ? pathname.slice(3) : pathname];
  if (target) {
    const url = request.nextUrl.clone();
    url.pathname = `${urdu ? "/ur" : ""}${target}`;
    return NextResponse.redirect(url, 308);
  }
  return intl(request);
}

export const config = {
  // Everything except API routes, Next internals, files with an extension (images, robots.txt…) and
  // the Strapi admin panel's paths (STRAPI_ADMIN_PREFIXES in src/lib/cms-admin.ts), which are proxied to
  // Strapi untouched. Each prefix must end at "/" or the end of the path, so /administration stays a page.
  matcher:
    "/((?!api|_next|_vercel|(?:admin|content-manager|content-type-builder|upload|uploads|i18n|users-permissions|email|uswat)(?:/|$)|.*\\..*).*)",
};
