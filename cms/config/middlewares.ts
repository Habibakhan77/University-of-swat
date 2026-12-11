import type { Core } from '@strapi/strapi';

const config: Core.Config.Middlewares = [
  'strapi::logger',
  'strapi::errors',
  'strapi::security',
  'strapi::cors',
  'strapi::poweredBy',
  // Per-IP limit on sign-in, registration and password reset (src/middlewares/auth-rate-limit.ts).
  { name: 'global::auth-rate-limit', config: { max: 20, windowMs: 15 * 60_000 } },
  'strapi::query',
  'strapi::body',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
];

export default config;
