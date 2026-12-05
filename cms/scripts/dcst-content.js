/**
 * DCST content: boots Strapi without the HTTP server, runs scripts/seed/dcst-content.ts (compiled by Strapi into
 * dist/) and shuts down. Adds the Department of Computer and Software Technology achievements, news, labs,
 * gallery photos and publications from scripts/seed/data/dcst.ts. Safe to run again.
 *
 *   npm run dcst-content
 */
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

async function main() {
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'warn';
  let failed = false;
  try {
    const { runDcstContent } = require(path.join(appContext.distDir, 'scripts', 'seed', 'dcst-content.js'));
    await runDcstContent(app, { revalidate: true });
  } catch (err) {
    failed = true;
    console.error('[dcst] Failed:', err instanceof Error ? err.message : err);
  }
  await app.destroy();
  process.exit(failed ? 1 : 0);
}

main();
