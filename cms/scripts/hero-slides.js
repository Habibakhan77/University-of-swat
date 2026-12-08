/**
 * Hero slides: boots Strapi without the HTTP server, runs scripts/seed/hero-slides.ts (compiled by
 * Strapi into dist/) and shuts down. Makes the existing hero slides match HERO_SLIDES and HERO_PHOTOS
 * (texts, photos, focal points, credit switch) and deletes any others, without a full reseed.
 *
 *   npm run hero-slides   # after npm run seed; safe to run again
 */
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

async function main() {
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'warn';
  let failed = false;
  try {
    const { runHeroSlides } = require(path.join(appContext.distDir, 'scripts', 'seed', 'hero-slides.js'));
    await runHeroSlides(app);
  } catch (err) {
    failed = true;
    console.error('[hero] Failed:', err instanceof Error ? err.message : err);
  }
  await app.destroy();
  process.exit(failed ? 1 : 0);
}

main();
