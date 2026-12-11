# Preview snapshot on Vercel (frontend only, no Strapi)

The `preview` branch holds a version of the website that runs **without Strapi or a database**. With
`SNAPSHOT_MODE=true`, every page reads its content from a snapshot of the published content
(`frontend/snapshot/content.json`) and its images from `frontend/public/snapshot-media/`.

It is a **preview**, not the official website:

- one small, muted line at the very bottom of the footer on every page: "Student project preview — not the official
  University of Swat website" (Urdu on Urdu pages);
- `<meta name="robots" content="noindex, nofollow">` on every page, plus an `X-Robots-Tag: noindex, nofollow` header
  on every response;
- `robots.txt` is `Disallow: /`, with no sitemap line; `sitemap.xml` is empty. Don't submit anything to search consoles;
- no admin panel: the admin links are hidden and `/admin` returns 404 (so the demo panel is gone too);
- forms (contact, notice alerts) show "Forms are disabled in the preview" instead of a form.

Search (Ctrl+K and `/search`), the merit calculator, program compare, filters and the "Ask the University"
assistant keep working. The assistant answers from the FAQs and site content and needs no API key.

`main` stays clean: the snapshot JSON and images exist only on `preview`.

---

## Deploy it on Vercel (you, in the browser)

No secrets are needed. The preview talks to no server.

1. **Sign in** at <https://vercel.com> with your GitHub account (Hobby plan is enough).
2. **Add New… → Project → Import Git Repository**, choose `Habibakhan77/University-of-swat`
   (allow Vercel access to the repository if it asks).
3. On the configuration screen:
   - **Project Name:** e.g. `uswat-preview` (the URL becomes `https://uswat-preview.vercel.app`).
   - **Framework Preset:** Next.js (detected automatically).
   - **Root Directory:** click **Edit** and choose **`frontend`**.
   - **Build and Output Settings:** leave the defaults (`npm install`, `npm run build`, output `.next`).
   - **Environment Variables:** add these two:

     | Name | Value |
     | --- | --- |
     | `SNAPSHOT_MODE` | `true` |
     | `NEXT_PUBLIC_SITE_URL` | `https://uswat-preview.vercel.app` (your project's URL from the Project Name above) |

     Do **not** add `STRAPI_URL`, `STRAPI_API_TOKEN`, `REVALIDATE_SECRET` or anything from `.env` files.
4. Click **Deploy**. This first deployment builds the **default branch (`main`)**, which has no snapshot, so
   it will fail or come out empty. That is expected: the next steps switch the project to `preview`.
5. Open the project → **Settings → Environments → Production** (older layout: **Settings → Git**), and set the
   **Branch Tracking / Production Branch** to **`preview`**. Save.
6. Optional, so `main` pushes never build here: **Settings → Git → Ignored Build Step**, choose **Custom**,
   and enter:

   ```sh
   if [ "$VERCEL_GIT_COMMIT_REF" = "preview" ]; then exit 1; else exit 0; fi
   ```

   (Exit 1 means "build", exit 0 means "skip".)
7. **Deployments → Create Deployment** (or the **⋯ → Redeploy** menu), pick the branch **`preview`**, deploy.
   The build takes about 3–5 minutes (1,075 pages).
8. **Check** the deployment: open the URL, confirm the preview line at the bottom of the footer, try `/ur`, Ctrl+K search, the
   merit calculator, and `<URL>/robots.txt` (should say `Disallow: /`).
9. If the URL differs from what you typed in step 3, update `NEXT_PUBLIC_SITE_URL` (Settings → Environment
   Variables) and redeploy. It's used for canonical links and social-card URLs.

Node version: Vercel reads `"engines": { "node": ">=22 <23" }` from `frontend/package.json` and uses Node 22.

---

## How it works

| Piece | Where |
| --- | --- |
| Export from a running Strapi (published only, EN + UR, images → WebP) | `scripts/export-snapshot.ts` |
| Differential test: same queries to Strapi and the snapshot, identical answers | `scripts/verify-snapshot.ts` |
| Snapshot query engine (Strapi REST: filters, sort, fields, populate, pagination, locales) | `frontend/src/lib/snapshot/engine.ts` |
| The switch | `SNAPSHOT_MODE=true` (`frontend/src/lib/snapshot/mode.ts`; copied to `NEXT_PUBLIC_SNAPSHOT_MODE`) |

The website's loaders are unchanged: `strapiGet()` (and the proxy's slug guard and old-URL redirect map) answer
the same REST queries from the snapshot instead of over HTTP. All 3,862 old-website redirects come from the
snapshot too.

**What the export leaves out:** drafts and unpublished entries (including the posts hidden because they list
students' personal data), private fields (`accountEmail`, `editorEmails`, `importNote`, `reviewNote`…), admin
users, API tokens, subscribers, contact messages and alert logs. It reads only Strapi's public REST API with
`status=published`. Before writing, it refuses to save if any private field name or any secret value from
`cms/.env` / `frontend/.env.local` appears in the output.

**Media:** 322 images used by published content (hero, covers, faculty photos, logos, gallery) → WebP, max
1920 px wide, 18.6 MB in total. PDFs and Word files (444 MB) are **not** copied: each links to its original on
uswat.edu.pk. That's the file itself for 565 of them, and for 25 the uswat.edu.pk page that published it
(no direct file address was stored). A file with no known address shows "Available at the university office"
instead of a link. There are none in the current snapshot (`frontend/snapshot/office-only-files.json` is empty).

### Refreshing the snapshot

On the dev laptop, with Strapi running (`cms: npm run develop`):

```sh
git checkout preview
git merge main                              # bring in new website code
node scripts/export-snapshot.ts             # ~45 s; prints sizes and the office-only count
node scripts/verify-snapshot.ts             # must say 84/84 identical
git add frontend/snapshot frontend/public/snapshot-media && git commit -m "preview: refresh snapshot"
git push                                    # Vercel redeploys the preview branch
```

Stop and think before committing if the images grow past ~150 MB.

### Testing it locally without Strapi

Stop Strapi first, then:

```sh
cd frontend
SNAPSHOT_MODE=true NEXT_PUBLIC_SITE_URL=http://localhost:3100 BUILD_CPUS=2 npm run build
SNAPSHOT_MODE=true npx next start -p 3100
# in another terminal, from the repo root:
BASE_URL=http://localhost:3100 SNAPSHOT_MODE=true npm run test:smoke
```

In snapshot mode the smoke test reads content facts from the snapshot. It skips the Strapi admin, API and demo
checks and checks the preview rules instead: footer preview line, noindex, `X-Robots-Tag`, `robots.txt`, no admin link,
`/admin` → 404, forms switched off. Its private-field and CNIC scans run on the snapshot itself.

### Last local run (11 Dec 2026, Strapi stopped)

- Build: **148 s**, 1,075 pages generated (2 workers), no Strapi requests or errors.
- Output: `.next/server` 398 MB (prerendered HTML/RSC of all pages), `.next/static` 2.2 MB,
  `snapshot/` 5.5 MB, `public/snapshot-media/` 18.6 MB.
- Smoke test: **639/639** checks passed (pages 238, preview rules 283, 404s 22, redirects 11, hidden entries
  28, headers 20, SEO files 3, snapshot fields 27, rate limit 7).
- The file traces of the proxy and of the pages include `snapshot/content.json`, so Vercel ships it with
  every server function.
