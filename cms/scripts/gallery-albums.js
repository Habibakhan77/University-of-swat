/**
 * Gallery albums: boots Strapi without the HTTP server, runs scripts/seed/gallery-albums.ts (compiled by
 * Strapi into dist/) and shuts down. Creates the albums in data/gallery.ts from the real photos the site
 * already has, and files the official downloads under their Downloads centre section.
 *
 *   npm run gallery-albums   # safe to run again: existing albums are never changed
 */
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

async function main() {
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'warn';
  let failed = false;
  try {
    const { runGalleryAlbums } = require(path.join(appContext.distDir, 'scripts', 'seed', 'gallery-albums.js'));
    await runGalleryAlbums(app);
  } catch (err) {
    failed = true;
    console.error('[gallery-albums] Failed:', err instanceof Error ? err.message : err);
  }
  await app.destroy();
  process.exit(failed ? 1 : 0);
}

main();
