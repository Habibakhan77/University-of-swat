/**
 * DCST teacher profiles: boots Strapi without the HTTP server, runs scripts/seed/dcst-profiles.ts (compiled by
 * Strapi into dist/) and shuts down. Writes DRAFTS only, from scripts/seed/data/dcst-profiles.ts; the website
 * changes only after a reviewer publishes them. Safe to run again.
 *
 *   npm run dcst-profiles                 drafts (profile details, Urdu biographies, publications)
 *   npm run dcst-profiles -- --publish    after review: publish those drafts
 */
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

async function main() {
  const publish = process.argv.includes('--publish');
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'warn';
  let failed = false;
  try {
    const { runDcstProfiles } = require(path.join(appContext.distDir, 'scripts', 'seed', 'dcst-profiles.js'));
    await runDcstProfiles(app, { publish, revalidate: publish });
  } catch (err) {
    failed = true;
    console.error('[profiles] Failed:', err instanceof Error ? err.message : err);
  }
  await app.destroy();
  process.exit(failed ? 1 : 0);
}

main();
