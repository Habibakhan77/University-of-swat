import type { Core } from '@strapi/strapi';

/** Document-service actions that read entries. */
const READ_ACTIONS: ReadonlySet<string> = new Set(['findMany', 'findOne', 'findFirst', 'count']);

interface RequestAuth {
  strategy?: { name?: string };
}

/**
 * Drafts stay private. Strapi's REST API answers `?status=draft` for any caller allowed to `find` a type, so
 * without this anyone could read unpublished entries (draft publications, profile drafts awaiting review,
 * editor notes) from the public API. A content-API request (`/api/...`) sees drafts only with an API token;
 * every other caller gets the published version. The admin panel uses its own routes and is not affected.
 */
export function registerDraftGuard(strapi: Core.Strapi): void {
  strapi.documents.use(async (ctx, next) => {
    if (!READ_ACTIONS.has(ctx.action)) return next();
    const request = strapi.requestContext.get();
    const path = request?.request?.path ?? '';
    if (!path.startsWith('/api/')) return next();
    const params = ctx.params as { status?: string } | undefined;
    if (params?.status !== 'draft') return next();
    const auth = request?.state?.auth as RequestAuth | undefined;
    if (auth?.strategy?.name !== 'api-token') params.status = 'published';
    return next();
  });
}
