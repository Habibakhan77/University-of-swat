import { factories } from '@strapi/strapi';
import { liveCount, type Source } from '../../../bootstrap/live-count';

interface StatEntry {
  source?: Source;
  value?: number | null;
}

/**
 * Stats with a `source` other than "manual" get their `value` counted live from the
 * database, so the homepage counters can never show 0 or go stale.
 */
export default factories.createCoreController('api::stat.stat', ({ strapi }) => ({
  async find(ctx) {
    const response = await super.find(ctx);
    const items = (response?.data ?? []) as StatEntry[];
    const cache = new Map<Source, number>();
    for (const item of items) {
      if (!item.source || item.source === 'manual') continue;
      if (!cache.has(item.source)) cache.set(item.source, await liveCount(strapi, item.source));
      item.value = cache.get(item.source) ?? 0;
    }
    return response;
  },
}));
