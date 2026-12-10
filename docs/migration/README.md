# Moving from the old WordPress site

Status on 10 December 2026: **done** on the development database. The same steps run unchanged against the
server's Strapi (see "On the server" below).

| Step | Result | Report |
|---|---|---|
| 1. Dry run (read only) | 1,221 posts, 219 pages, 5 categories, 2,165 PDFs counted | [DRY_RUN.md](DRY_RUN.md) |
| 2. Import, phase A (text) | All 1,221 posts accounted for: 1,173 imported (749 news/announcements/events, 213 tenders, 211 jobs), 48 already in Strapi | [IMPORT_A.md](IMPORT_A.md) |
| 3. Import, phase B (files) | 903 PDFs attached, 32 cover images, 444 MB | [IMPORT_B.md](IMPORT_B.md) |
| 4. Personal data hidden | **53 entries unpublished** (34 posts, 19 jobs): merit lists, results, scholarship lists, applicants' quantification sheets. Kept as drafts, nothing deleted. **The University should decide** what to do with them | [PERSONAL_DATA.md](PERSONAL_DATA.md) |
| 5. Old-URL redirects | **3,809 old addresses** answer with a 301 to the new page: posts (`/yyyy/mm/slug/`, `?p=ID`), pages (`?page_id=ID`), categories and copied files (`/wp-content/uploads/…`). Hidden posts go to News; anything else only WordPress had goes to a "This page has moved" page with search. Plus 53 entries for the hidden entries' own new-site addresses (`/news/<slug>` → 307 to News while unpublished): **3,862** in all | [REDIRECTS.md](REDIRECTS.md) |

The tools are in [`tools/wp-migrate/`](../../tools/wp-migrate/README.md). Each step can be run again safely.

## Decisions waiting for the University

1. **The 53 hidden entries** ([PERSONAL_DATA.md](PERSONAL_DATA.md)). For each: publish it again, keep it hidden,
   or delete it. Every entry's *Import note* says "Hidden: contains students'/applicants' personal data – the
   University should decide", and the list links to each one in the admin panel. Old merit lists published as
   *pages* on the old site (`/provisional-merit-list-of-…`) were not imported; their addresses lead to the
   Admissions page's merit-list section.
2. **36 old pages with no counterpart yet** ([REDIRECTS.md](REDIRECTS.md#pages-with-no-counterpart-yet-36)):
   one-off news pages, e-Office/LMS/Office 365 pages, units the new site doesn't list (Home Economics,
   affiliated colleges…). They lead to the "moved" page. An editor can give any of them a real address in
   *Content Manager → Old Website Redirect*.
3. **Services that live on uswat.edu.pk paths:** e-Office is linked as `https://uswat.edu.pk/e-office/`. Once the
   domain points at the new server, that path belongs to the new website, so e-Office needs its own address
   (e.g. `eoffice.uswat.edu.pk`) before the switch. See DEPLOY.md, 4.2.

## How the redirects work

- The map is ordinary Strapi content (*Old Website Redirect*: old path, new path, source, note). The script
  writes entries with source **import**. Entries editors add have source **manual**, and the script never changes them.
- The website (`frontend/src/proxy.ts`, `frontend/src/lib/legacy-redirects.ts`) keeps the whole map in memory,
  reloads it every 5 minutes, and answers an old address with a **301**. Lookups compare old paths in lower case,
  without the trailing slash, after percent-decoding (`frontend/src/lib/legacy-key.ts`, shared with the script).
- **Unknown old addresses** (`/yyyy/mm/…`, `/wp-content/…`, `/category/…`, `/feed`, `?p=`, `?page_id=` and so on) get
  a **302** to `/moved?from=<old path>`. 302 rather than 301, so a real redirect added later isn't hidden by
  browser caches. Other unknown addresses show the normal 404.
- `/moved` shows the old address, the five pages that best match its words, a search box and the main sections.
  It works without JavaScript and is not indexed.

## On the server

After the content is on the server (DEPLOY.md, 4.2), run these on the server, or on a machine whose `cms/.env`
points at the server's database:

```bash
node tools/wp-migrate/src/personal-data.ts       # read only: finds the entries (needs the import's .cache)
node tools/wp-migrate/src/hide-personal-data.ts  # unpublishes them, adds the note, writes PERSONAL_DATA.md
node tools/wp-migrate/src/redirects.ts           # writes the redirect map (--dry-run to only count)
```

A Strapi transfer (`strapi transfer`) or a database restore copies the hidden state and the redirect map with
the rest of the content, so then these steps need not be run again.
