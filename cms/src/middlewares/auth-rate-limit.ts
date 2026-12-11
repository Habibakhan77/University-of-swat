import type { Core } from '@strapi/strapi';

/**
 * Per-IP limit on every sign-in, registration and password-reset endpoint (admin panel and the public
 * /api/auth routes), on top of Strapi's own limits.
 *
 * Strapi's built-in limiters (admin.rateLimit, users-permissions ratelimit; config/admin.ts, config/plugins.ts)
 * count per email + path + IP, so trying many different emails from one address never trips them. This one
 * counts per IP only: after MAX attempts in WINDOW_MS, further attempts get 429 until the window ends.
 * Successful and failed attempts count alike (the request is limited before Strapi checks the password).
 *
 * In memory: one Strapi process. Behind Nginx (production) the client IP comes from X-Forwarded-For when
 * IS_PROXIED=true (config/server.ts); Nginx also limits these paths (nginx.conf, zone cms_login).
 */

interface Options {
  /** Attempts allowed per IP per window. */
  max?: number;
  windowMs?: number;
}

const AUTH_PATHS = new Set([
  '/admin/login',
  '/admin/register-admin',
  '/admin/register',
  '/admin/forgot-password',
  '/admin/reset-password',
  '/api/auth/local',
  '/api/auth/local/register',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
  '/api/auth/change-password',
]);

/** Above this many tracked IPs, expired entries are swept (keeps memory bounded under a spray of addresses). */
const SWEEP_AT = 5_000;

export default (options: Options = {}, { strapi }: { strapi: Core.Strapi }) => {
  const max = options.max ?? 20;
  const windowMs = options.windowMs ?? 15 * 60_000;
  const hits = new Map<string, { count: number; resetAt: number }>();

  const sweep = (now: number) => {
    for (const [ip, entry] of hits) if (entry.resetAt <= now) hits.delete(ip);
  };

  return async (ctx: { method: string; path: string; ip: string; status: number; body: unknown; set(field: string, value: string): void }, next: () => Promise<void>) => {
    const path = ctx.path.toLowerCase().replace(/\/+$/, '');
    if (ctx.method !== 'POST' || !AUTH_PATHS.has(path)) return next();

    const now = Date.now();
    if (hits.size > SWEEP_AT) sweep(now);
    const ip = ctx.ip || 'unknown';
    let entry = hits.get(ip);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }
    entry.count += 1;

    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      if (entry.count === max + 1) strapi.log.warn(`[auth-rate-limit] ${ip} reached ${max} sign-in attempts; blocked for ${retryAfter}s`);
      ctx.set('Retry-After', String(retryAfter));
      ctx.status = 429;
      // Strapi's error shape, so the admin panel shows its usual "Too many requests" message.
      ctx.body = { data: null, error: { status: 429, name: 'RateLimitError', message: 'Too many requests, please try again later.', details: {} } };
      return;
    }
    return next();
  };
};
