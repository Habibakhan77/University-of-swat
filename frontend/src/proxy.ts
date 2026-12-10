import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { ENTRY_SECTIONS, entryState, type EntrySection } from "./lib/entry-guard";
import { hiddenEntryRedirect, matchLegacy } from "./lib/legacy-redirects";

const intl = createMiddleware(routing);

/** Short addresses for printed material and the homepage finder; the query string (filters) is kept. */
const SHORT_PATHS: Record<string, string> = { "/programs": "/academics/programs" };

/** A news post, tender or job page: /news/<slug>, /ur/jobs/<slug>… */
const ENTRY_PAGE = new RegExp(`^(?:/ur)?/(${Object.keys(ENTRY_SECTIONS).join("|")})/([^/]+)/?$`);

const decode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const urdu = pathname === "/ur" || pathname.startsWith("/ur/");
  const target = SHORT_PATHS[urdu ? pathname.slice(3) : pathname];
  if (target) {
    const url = request.nextUrl.clone();
    url.pathname = `${urdu ? "/ur" : ""}${target}`;
    return NextResponse.redirect(url, 308);
  }

  // A post, tender or job that is not published: decided here, so the answer is a real redirect or 404 status
  // (inside the page it would arrive after the 200 of the streamed shell). See lib/entry-guard.ts.
  const entry = ENTRY_PAGE.exec(pathname);
  if (entry) {
    const section = entry[1] as EntrySection;
    const slug = decode(entry[2] ?? "");
    if ((await entryState(section, slug)) === "missing") {
      // Hidden entries (students' personal data) → the News page, while they stay unpublished.
      const target = await hiddenEntryRedirect(`/${section}/${slug}`);
      if (target) return NextResponse.redirect(new URL(`${urdu ? "/ur" : ""}${target}`, request.nextUrl), 307);
      // Anything else: the localized 404 page with a 404 status (the catch-all route matches no content).
      return NextResponse.rewrite(new URL(`/${urdu ? "ur" : "en"}/_missing/${section}`, request.nextUrl));
    }
  }

  // Addresses of the old WordPress site (it had no /ur pages): see lib/legacy-redirects.ts.
  if (!urdu) {
    const legacy = await matchLegacy(pathname, request.nextUrl.searchParams);
    if (legacy?.kind === "redirect") {
      // 301 so search engines move the old page's ranking over. The "moved" page is only a stand-in until an
      // editor sets a real address, so pointing there is temporary (302): browsers don't cache it for good.
      const temporary = legacy.location.startsWith("/moved");
      return NextResponse.redirect(new URL(legacy.location, request.nextUrl), temporary ? 302 : 301);
    }
    if (legacy?.kind === "moved") {
      const url = new URL("/moved", request.nextUrl);
      url.searchParams.set("from", legacy.from);
      return NextResponse.redirect(url, 302);
    }
  }
  return intl(request);
}

export const config = {
  matcher: [
    // Everything except API routes, Next internals, files with an extension (images, robots.txt…) and
    // the Strapi admin panel's paths (STRAPI_ADMIN_PREFIXES in src/lib/cms-admin.ts), which are proxied to
    // Strapi untouched. Each prefix must end at "/" or the end of the path, so /administration stays a page.
    "/((?!api|_next|_vercel|(?:admin|content-manager|content-type-builder|upload|uploads|i18n|users-permissions|email|uswat)(?:/|$)|.*\\..*).*)",
    // Old WordPress files and entry point (they have extensions, so the rule above skips them).
    "/wp-content/:path*",
    "/index.php",
  ],
};
