# To do

- Department, office, profile and program pages should return a real 404 for unknown slugs (same proxy
  approach). Today they show the 404 page under status 200, because with Cache Components the page streams its
  shell before it looks the slug up. News, tenders and jobs already do it in the proxy: see
  `frontend/src/lib/entry-guard.ts` (published slugs in memory, an unknown slug checked once with Strapi).
