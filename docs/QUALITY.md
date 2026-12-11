# Quality pack: speed, security, real 404s, smoke tests

Branch `quality-pack`, compared with the tag `before-quality-pack` (11 December 2026). Every number below comes
from **production builds** of both versions (`next build`, 2 workers), served side by side on the same laptop
(`next start` on :3100 and :3101) against the same local Strapi, measured in alternating runs.

> **About the Lighthouse numbers.** They are lab runs on the 8 GB development laptop, not the live server, and the
> site was served from `localhost` without Nginx, Cloudflare or HTTP/2. Desktop scores are stable to ±1–2 points
> here; mobile scores (simulated slow 4G and a 4× slower CPU) move several points between runs. The real scores
> should be taken with PageSpeed Insights once the site is on the server.

## Summary

| | Before | After |
| --- | --- | --- |
| Lighthouse desktop, homepage (performance) | 96, 96 | 97, 97 |
| Lighthouse desktop, /news | 96, 98 | 97, 99 |
| Homepage LCP, desktop (Lighthouse) | 1.28–1.29 s | 1.02–1.03 s |
| Lighthouse mobile, homepage | 80, 81 | 81, 79 |
| Lighthouse mobile, /news | 83, 84 | 83, 83 |
| Accessibility / Best practices / SEO (all runs) | 100 / 100 / 100 | 100 / 100 / 100 |
| Homepage bytes, desktop (Lighthouse, whole load) | 1,272 KB | 1,077 KB |
| Font bytes on an English page, desktop | 404 KB | 175 KB |
| Fonts fetched from Google at build time | yes | no (self-hosted) |
| Images preloaded on the homepage | 2 (crest + first hero photo) | 1 (first hero photo) |
| Homepage JavaScript in the HTML (gzip) | 219.4 KB | 217.2 KB |
| Homepage up-front JS (bundle analyzer, source / compressed) | 707.1 / 271.1 KB | 700.8 / 268.1 KB |
| Unknown department/office/profile/program/faculty/facility slug | 404 page with status **200** | status **404** |
| Security headers on pages | none from the app | 5 + report-only CSP (HSTS in production) |
| Smoke test (`npm run test:smoke`, 383 checks) | 349 pass | **383 pass** |
| Lighthouse runs that failed to record a trace (after build) | n/a | 0 of 8 (was up to 1 in 3, see COOP below) |

**Targets.** Desktop reaches the 95+ target on both pages measured (97–99). Mobile stays at about 80–83 in this
lab, below the 85 target. The time goes to React hydrating the page (the longest task, 180–300 ms in the
simulation) and to the simulated slow 4G network for the hero photo. Neither changed much in this pack, and the
mobile figure needs confirming with PageSpeed Insights on the server.

## 1. Speed

### Fonts (self-hosted)
- Inter, Noto Nastaliq Urdu and Merriweather now load with `next/font/local` from `frontend/src/fonts/` (see the
  README there for the source of each file). The build no longer contacts Google Fonts, and neither do visitors.
- **English pages no longer download the 235 KB Nastaliq font.** The language switcher shows one Urdu word,
  "اردو", on every English page, and that word alone loaded the whole font. It now uses a 2 KB subset of the same
  font containing just those letters; Urdu pages load the full font as before. Desktop homepage: font bytes
  404 → 175 KB, total bytes 1,272 → 1,077 KB, LCP 1.28 → 1.02 s.

### Images
- `/public` holds no large photos to convert. Its only JPEG, `brand/og-gate.jpg` (206 KB), is read by the server
  to draw the Open Graph share image (`/api/og`) and is never sent to browsers, so it stays as it is (the image
  generator does not accept AVIF). Every image on the pages comes from Strapi through `next/image`, which already
  serves AVIF/WebP at the requested width.
- Only the first hero slide is preloaded on the homepage. The header crest was preloaded on every page: Next.js's
  `priority` was removed, and the crest is now `fetchPriority="low"` too, because React 19 adds a preload for
  every `<img>` that is not lazy.
- The other hero slides' photos are mounted only after the page's `load` event (or at once if a visitor picks
  that slide). Stacked inside the viewport, `loading="lazy"` still fetched them immediately; on desktop the second
  photo (160 KB) downloaded at high priority alongside the first, which is the LCP image.
- Partner logos declared their full width without `sizes`, so `next/image` offered 1×/2× of the original file
  for a 40 px box. They now have `sizes="40px"`.
- An audit found no other `next/image` without `sizes` where it matters (the rest are fixed-width).

### Assistant and welcome popup
- The welcome popup's code loads only after the page has loaded and the browser is idle, and only for a visitor
  who has not seen this version inside its date window. Everyone else never downloads it.
- The assistant button loads on the visitor's first interaction (scroll, tap, key, pointer) or 6 s after the
  page has loaded. Its panel was already a separate chunk, fetched on first open.

### Bundle size (Turbopack analyzer)
The app builds with Turbopack, so `@next/bundle-analyzer` (webpack only) does not apply; we used Next.js's own
`next experimental-analyze --output` (`next analyze export --route "/[locale]"` for the data). The five biggest
browser chunks of the homepage:

| Chunk (homepage) | Size (source / compressed) | What it is | Up front? |
| --- | --- | --- | --- |
| React DOM + Next.js client | 227.8 / 76.1 KB | react-dom 199 KB, Next.js 26 KB | yes |
| Next.js router + RSC client | 161.7 / 65.7 KB | Next.js 137 KB, react-server-dom 24 KB | yes |
| Next.js app runtime | 110.0 / 38.5 KB | Next.js | yes |
| next-intl client | 42.6 / 14.7 KB | intl-messageformat 31 KB, use-intl, next-intl | yes |
| Assistant panel | 36.3 / 13.5 KB | our assistant code + lucide icons | no, on first open |

Our own code loaded up front on the homepage is about 25 KB (navigation, the program finder, the search
launcher, buttons, theme toggle). What changed: the assistant launcher and the welcome popup moved out of the
up-front bundle into chunks loaded after the page is interactive (707.1 → 700.8 KB up front).

Not changed, because it is not safe without wider testing:
- **intl-messageformat (31 KB)**: next-intl can precompile messages at build time (`experimental.messages.
  precompile`), which removes it from the browser. But `t.raw()` returns precompiled values then, and the site
  calls `t.raw()` in 17 places. Worth doing with a full visual review.
- **tailwind-merge (27.5 KB)**: used by `cn()` in client components to resolve conflicting classes; dropping it
  could change styling in subtle places.

### Welcome popup bug (scroll and clicks locked)
Cause: "Read message" navigated to the VC page without closing the popup. The router keeps the homepage mounted
but hidden, and its still-open modal `<dialog>` kept the new page inert, while `html:has(dialog:modal)` kept it
unscrollable (the Back button while the popup was open did the same). Now the popup closes whenever it is
hidden or unmounted, and "Read message" closes it before navigating. Checked in headless Chrome on the
production build: after Continue, ×, Esc and "Read message", the page scrolls and the element under the pointer
is the page, not the dialog.

## 2. Security

- **Headers** (`frontend/src/lib/security-headers.ts`, applied in `next.config.ts` to every path):
  `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: camera=(), microphone=(self), geolocation=(), payment=(), usb=()`, and
  `Strict-Transport-Security` in production only.
- **Content-Security-Policy in report-only mode**, allowing the Strapi media origin (`NEXT_PUBLIC_STRAPI_URL`,
  `STRAPI_URL`) for images and media and Google Maps for the contact page's map. Browsers send reports to
  `/api/csp-report`, which logs one short line per violation (at most 30 a minute, bodies over 16 KB refused).
  The proxied Strapi admin keeps its own CSP. To enforce it: rename the header to `Content-Security-Policy` once
  the production logs stay quiet.
- **Nginx no longer repeats the website's headers.** Its copies included an enforced CSP and `microphone=()`,
  which would have combined with the app's headers and blocked the assistant's voice input.
- **No Cross-Origin-Opener-Policy.** With `same-origin`, Chrome moves the page to a new process on navigation and
  Lighthouse/PageSpeed Insights intermittently lost the trace (`NO_NAVSTART`, no score): 1 in 3 desktop runs on
  the homepage, every run on /news. Without it, 8 of 8 runs completed.
- **Sign-in rate limit** (`cms/src/middlewares/auth-rate-limit.ts`): 20 attempts per IP per 15 minutes across
  `/admin/login`, admin registration and password reset, and `/api/auth/*`, then 429 with `Retry-After`.
  Strapi's built-in limiters (5 per email + IP per 5 minutes, now stated in `config/admin.ts` and
  `config/plugins.ts`) do not stop one address from trying many emails. Nginx's `cms_login` zone adds a third layer.
- **Demo mode:** with `DEMO_MODE=false` the `/uswat/demo-accounts` route is never registered, so the sign-in
  page has nothing to show (it adds the panel only when that route returns accounts). The smoke test checks it.
  The local `cms/.env` has `DEMO_MODE=true` for presentations; it must be `false` on the server.
- **Public API:**
  - no field named password, token or secret anywhere;
  - `accountEmail` (staff login) is private;
  - users, roles, uploads, contact messages, subscribers and alert logs answer 403/404 without a token;
  - admin and `/uswat/*` endpoints answer 401 (14 checked, directly and through the site's `/admin` proxy).
- **Personal data:** a scan of every public collection (all pages, English and Urdu) found no student data:
  - **CNIC numbers:** none. The 9 CNIC-shaped matches were image file names in links to the old site.
  - **Mobile numbers:** none for students. All 6 are published office or organiser contacts (Anti-Narcotics
    Society, the KPEF help line, a conference WhatsApp number, job and department contacts).
  - **Gmail addresses:** 2 faculty members (Zakirullah, Fazal Rabbi) use a Gmail address as their published
    contact email, and one conference uses one. These are staff contacts the University chose to publish; keep
    or replace them in Strapi.
  - The smoke test now fails if a CNIC number appears in any public text.
- **Hidden personal-data posts** (53 entries, unpublished): not returned by the public API even with
  `?status=draft` (`cms/src/bootstrap/draft-guard.ts`); their addresses answer 307 to News; they are absent from
  the search index and the sitemap.

## 3. Real 404s

`frontend/src/lib/entry-guard.ts` now covers every detail page: faculties, departments (and their gallery and
publications pages), programs, offices, campus-life facilities and faculty profiles, as well as news, tenders
and jobs. The proxy keeps the published slugs in memory (refreshed every 5 minutes, an unknown slug checked once
with Strapi), applies the same rules as the pages (a hidden department has no page, nor do its programs or its
members' profiles), and answers an unknown slug with the localized 404 page under a real **404** status.
`/academics/programs` and `/academics/programs/compare` are never treated as slugs. Before: 14 of the smoke
test's 22 unknown-address checks got status 200.

## 4. Smoke test

`npm run test:smoke` (repository root; Node 22's built-in TypeScript, no browser, no extra packages):
`BASE_URL` (default `http://localhost:3000`) and `STRAPI_URL` (default `http://localhost:1337`). 383 checks:

| Group | Checks | What |
| --- | --- | --- |
| page | 238 | 34 routes × English and Urdu (real slugs from Strapi): 200, a `<title>`, no "undefined"/"NaN" in visible text or attributes, Urdu pages `lang="ur" dir="rtl"` |
| 404 | 22 | unknown slugs for every detail page, English and Urdu |
| redirect | 11 | `/admission`, `/programs` (query kept), old WordPress posts, `?p=`, `/wp-content/` files, unknown old addresses → `/moved` |
| hidden | 28 | 12 hidden entries → 307 to News (and Urdu), absent from the public API (also `?status=draft`), the search index and the sitemap |
| headers | 20 | the five headers and the report-only CSP on three pages, HSTS only in production, the CSP report endpoint |
| admin | 25 | admin, content-manager, upload and `/uswat/*` endpoints without a token; private collections; `/api/revalidate` without its secret |
| fields | 28 | no password/token/private-email fields in 21 public types; `accountEmail` private; no CNIC numbers in published text |
| demo | 1 | demo accounts served only when the Strapi under test is in demo mode |
| ratelimit | 7 | the sign-in limiter, in-process (a live test would lock this machine's admin sign-in for 15 minutes) |

Results: before 349/383 (the 14 unknown-slug pages with status 200 and the 20 header checks), after 383/383 on
the production build. `/ur/faculty-directory` answered 500 once on the dev server while the laptop was out of
memory; on the production build it answers 200 every time, and the smoke test checks it on every run.

## How these numbers were taken

- Builds: `NEXT_PUBLIC_SITE_URL=http://localhost:31xx IMAGES_ALLOW_LOCAL_IP=1 BUILD_CPUS=2 npm run build`, the
  "before" build in a temporary git worktree of `before-quality-pack`.
- Lighthouse 12.8.2 (`npx`), default simulated throttling, `--preset=desktop` for desktop, before and after runs
  alternating so both see the same machine state (benchmark index 2,650–2,910 in the counted runs). The table quotes the last alternating set, run on the
  final build; earlier sets during the work gave the same picture (desktop before 96, after 97–98; mobile 75–81
  for both).
- Page weight: the scripts, stylesheets and preloads named in each page's HTML, gzip-compressed sizes.
- Bundle: `next experimental-analyze --output --experimental-app-only`, then `next experimental-analyze export
  --route "/[locale]"` for module-level sizes.
