/**
 * Program facts from official documents: boots Strapi without the HTTP server, runs
 * scripts/seed/program-details.ts (compiled by Strapi into dist/) and shuts down. Safe to run again: it fills
 * only empty fields and keeps editors' changes.
 *
 *   npm run program-details
 */
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

async function main() {
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'warn';
  let failed = false;
  try {
    const { runProgramDetails } = require(path.join(appContext.distDir, 'scripts', 'seed', 'program-details.js'));
    await runProgramDetails(app, { revalidate: true });
  } catch (err) {
    failed = true;
    console.error('[programs] Failed:', err instanceof Error ? err.message : err);
  }
  await app.destroy();
  process.exit(failed ? 1 : 0);
}

main();
