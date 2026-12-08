# wp-migrate: import the old WordPress site into Strapi

Node 22 (runs the TypeScript directly, no dependencies to install).

| Step | Command | Writes to Strapi? |
|---|---|---|
| Dry run (counts only) | `node tools/wp-migrate/src/dry-run.ts` | No. Writes `docs/migration/DRY_RUN.md` |
| Type check | `frontend/node_modules/.bin/tsc -p tools/wp-migrate` | No |

## Being polite to uswat.edu.pk

- One request at a time, at least 4 seconds apart (`WP_GAP_MS` to change it, never below 3000).
- Every answer is cached in `.cache/` (gitignored), so a re-run does not ask the old site again.
- On HTTP 403/429, a refused or reset connection, a timeout or a firewall page instead of JSON, the run
  **stops** (exit code 2) rather than retrying. Change network, wait, and run again; it continues from the cache.

## Token

The import step needs a Strapi API token in `tools/wp-migrate/.env` (copy `.env.example`). The file is
gitignored. Paste the token yourself, and delete the token in Strapi (Settings → API Tokens) after the
migration. The dry run does not need it: it only reads Strapi's public API.
