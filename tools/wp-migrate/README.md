# wp-migrate: import the old WordPress site into Strapi

Node 22 (runs the TypeScript directly, no dependencies to install).

| Step | Command | Writes to Strapi? |
|---|---|---|
| Dry run (counts only) | `node tools/wp-migrate/src/dry-run.ts` | No. Writes `docs/migration/DRY_RUN.md` |
| Import phase A: text, dates, categories, departments, source links | `node tools/wp-migrate/src/import.ts --phase=a` | Yes. Reads the old site only from the dry run's cache (no requests to it) |
| Import phase B: PDFs + one-off featured images | `node tools/wp-migrate/src/import.ts --phase=b` | Yes. Downloads from the old site, 4 s apart |
| Try a few first | add `--limit=3` to either phase | Yes |
| Find posts with personal data (merit lists, results, applicants) | `node tools/wp-migrate/src/personal-data.ts` | No. Writes `.cache/personal-data.json` (needs `npm i --prefix tools/wp-migrate` once, to read PDFs) |
| Hide them (unpublish, keep as drafts, add a note) | `node tools/wp-migrate/src/hide-personal-data.ts` | Yes. Writes `docs/migration/PERSONAL_DATA.md` |
| Old-URL redirect map | `node tools/wp-migrate/src/redirects.ts` (`--dry-run` to count only) | Yes, Old Website Redirect entries. Report: `docs/migration/REDIRECTS.md` |
| Type check | `frontend/node_modules/.bin/tsc -p tools/wp-migrate` | No |

The last three boot Strapi inside the script (`src/strapi-app.ts`, from `cms/dist`, no HTTP server) and use its
document service, so they need no admin login or API token, and a running `npm run develop` is not restarted.
Hiding fires the website's revalidate webhook as usual. The redirect script switches webhooks off for its own
process, because redirects change no page. See [docs/migration/README.md](../../docs/migration/README.md).

Both phases can be run again safely. An old post is skipped when Strapi already has its source URL (drafts
included), the same title on the same date, or when `.cache/import-state.json` records it as imported. Phase B
continues where it stopped, and downloaded files stay in `.cache/files/`, so nothing is fetched twice.

### What the import decides, and where it says so

Every imported entry has an editor-only **importNote** field. It's private: never sent by the public API or shown
on the website. The note holds the WordPress post ID, the original link and anything that was decided rather than
copied:

- **Type:** from the WP category (Tender > Jobs > Events > Announcements > Latest News when a post has several).
- **Department:** linked only when the title names exactly one department.
- **Tender/job status:** closed or open from a closing date stated in the text. With no closing date, posts more
  than 90 days old are closed ("Status inferred"). The date found goes in the note only; the website's closing-date
  field stays empty because the old text rarely gives a time.
- **Job type:** from the title, else the text. If neither says, the default "faculty" is used and the note says so.
- **Photos in the text** aren't downloaded. They're listed at the end of the post as links to the old site.
  Featured images are imported only when no other post uses the same image (the shared logo isn't imported).

## Being polite to uswat.edu.pk

- One request at a time, at least 4 seconds apart (`WP_GAP_MS` to change it, never below 3000).
- Every answer is cached in `.cache/` (gitignored), so a re-run does not ask the old site again.
- On HTTP 403/429, a refused or reset connection, a timeout or a firewall page instead of JSON, the run
  **stops** (exit code 2) rather than retrying. Change network, wait, and run again; it continues from the cache.

## Token

The import step needs a Strapi API token in `tools/wp-migrate/.env` (copy `.env.example`). The file is
gitignored. Paste the token yourself, and delete the token in Strapi (Settings → API Tokens) after the
migration. The dry run does not need it: it only reads Strapi's public API.
