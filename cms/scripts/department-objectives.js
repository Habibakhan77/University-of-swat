/**
 * Department objectives: boots Strapi without the HTTP server, runs scripts/seed/department-objectives.ts (compiled into
 * dist/) and shuts down. Fills the official Objectives / Aims of the departments that publish them.
 *
 *   npm run department-objectives
 */
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

async function main() {
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'warn';
  let failed = false;
  try {
    const { runDepartmentObjectives } = require(path.join(appContext.distDir, 'scripts', 'seed', 'department-objectives.js'));
    await runDepartmentObjectives(app);
  } catch (err) {
    failed = true;
    console.error('[objectives] Failed:', err instanceof Error ? err.message : err);
  }
  await app.destroy();
  process.exit(failed ? 1 : 0);
}

main();
