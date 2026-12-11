/**
 * Security headers of the website, set by Next.js (next.config.ts) so they are the same behind Nginx, on
 * `next start` and in development. Nginx adds no copies for the website (nginx/snippets/site-headers.conf).
 *
 * The Content-Security-Policy is sent as Content-Security-Policy-Report-Only for now: browsers report what
 * it would block (to /api/csp-report, logged by the server) without blocking anything. Once the reports
 * stay empty in production, rename the header to Content-Security-Policy to enforce it.
 *
 * Plain module (no "server-only", no path aliases): next.config.ts imports it.
 */

/** Paths proxied to the Strapi admin panel, which sends its own CSP (see STRAPI_ADMIN_PREFIXES). */
const ADMIN_PATHS = "admin|content-manager|content-type-builder|upload|uploads|i18n|users-permissions|email|uswat";

export const CSP_REPORT_PATH = "/api/csp-report";

export interface HeaderOptions {
  production: boolean;
  /** Origins Strapi media are served from (STRAPI_URL, NEXT_PUBLIC_STRAPI_URL, the cms.<domain> host…). */
  mediaOrigins: string[];
}

export function contentSecurityPolicy({ production, mediaOrigins }: HeaderOptions): string {
  const media = [...new Set(mediaOrigins)].join(" ");
  const directives: Record<string, string> = {
    "default-src": "'self'",
    // Next.js streams page data in inline <script> tags and the pages are prerendered (no per-request nonce),
    // so inline scripts are needed. Development also needs eval (React's debugging) and the HMR websocket.
    "script-src": `'self' 'unsafe-inline'${production ? "" : " 'unsafe-eval'"}`,
    "style-src": "'self' 'unsafe-inline'",
    // Images normally go through /_next/image ('self'); Strapi media links (PDF thumbnails, OG images) too.
    "img-src": `'self' data: blob: ${media}`,
    "font-src": "'self' data:",
    "connect-src": `'self'${production ? "" : " ws: wss:"}`,
    "media-src": `'self' ${media}`,
    // The contact page's Google Map, loaded only when the visitor asks for it.
    "frame-src": "https://maps.google.com https://www.google.com",
    "worker-src": "'self' blob:",
    "manifest-src": "'self'",
    "object-src": "'none'",
    "base-uri": "'self'",
    "form-action": "'self'",
    "frame-ancestors": "'none'",
    "report-uri": CSP_REPORT_PATH,
    "report-to": "csp",
  };
  return Object.entries(directives)
    .map(([name, value]) => `${name} ${value}`.trim())
    .join("; ");
}

type Header = { key: string; value: string };
type HeaderRule = { source: string; headers: Header[] };

export function securityHeaders(options: HeaderOptions): HeaderRule[] {
  const common: Header[] = [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // The assistant's voice input uses the microphone on this site only; nothing else is allowed.
    { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=(), usb=()" },
    // No Cross-Origin-Opener-Policy: with "same-origin" Chrome swaps the page into a new process on navigation,
    // and Lighthouse (PageSpeed Insights) then intermittently loses the trace (NO_NAVSTART, no performance
    // score). Tested Dec 2026: 1 in 3 desktop runs failed on /, every run on /news; none without the header.
    // The site opens no cross-origin popups, so the header protected little.
  ];
  // HSTS only in production: on localhost it would pin the browser to HTTPS for every local project.
  if (options.production) common.push({ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" });

  return [
    { source: "/:path*", headers: common },
    {
      // Every website path, but not the proxied Strapi admin panel (it sends its own policy).
      source: `/:path((?!(?:${ADMIN_PATHS})(?:/|$)).*)`,
      headers: [
        { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicy(options) },
        { key: "Reporting-Endpoints", value: `csp="${CSP_REPORT_PATH}"` },
      ],
    },
  ];
}
