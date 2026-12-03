import type { Core } from '@strapi/strapi';
import { liveCount } from './live-count';

/*
 * GET /uswat/login-stats  numbers on the sign-in page (cms/src/admin/login). Public, because nobody is signed
 * in yet: it returns three totals that the website shows too, and nothing else.
 */

/** Keeps repeated calls from reaching the database. */
const CACHE_MS = 60_000;

interface LoginStats {
  departments: number;
  programs: number;
  facultyMembers: number;
}

export function registerLoginStatsRoute(strapi: Core.Strapi): void {
  let cached: { at: number; stats: Promise<LoginStats> } | null = null;

  const count = async (): Promise<LoginStats> => {
    const [departments, programs, facultyMembers] = await Promise.all([
      liveCount(strapi, 'departments'),
      liveCount(strapi, 'programs'),
      liveCount(strapi, 'faculty_members'),
    ]);
    return { departments, programs, facultyMembers };
  };

  const handler = async (ctx: { body: unknown }) => {
    if (!cached || Date.now() - cached.at > CACHE_MS) {
      const entry = { at: Date.now(), stats: count() };
      cached = entry;
      // A failed count is not kept, so the next visit tries again.
      entry.stats.catch(() => {
        if (cached === entry) cached = null;
      });
    }
    ctx.body = await cached.stats;
  };

  strapi.server.routes({
    type: 'admin',
    prefix: '/uswat',
    routes: [{ method: 'GET', path: '/login-stats', handler, config: { auth: false } }],
  } as unknown as Parameters<Core.Strapi['server']['routes']>[0]);
}
