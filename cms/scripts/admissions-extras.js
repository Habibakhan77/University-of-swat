/**
 * Admissions extras: boots Strapi without the HTTP server, runs scripts/seed/admissions-extras.ts (compiled by Strapi into
 * dist/) and shuts down. Adds the merit-formula settings, documents checklist and Welcome popup.
 *
 *   npm run admissions-extras
 */
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

async function main() {
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'warn';
  let failed = false;
  try {
    const { runAdmissionsExtras } = require(path.join(appContext.distDir, 'scripts', 'seed', 'admissions-extras.js'));
    await runAdmissionsExtras(app);
  } catch (err) {
    failed = true;
    console.error('[extras] Failed:', err instanceof Error ? err.message : err);
  }
  await app.destroy();
  process.exit(failed ? 1 : 0);
}

main();
