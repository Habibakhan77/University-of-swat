import type { Core, UID } from '@strapi/strapi';

const FACULTY = 'api::faculty.faculty' satisfies UID.ContentType;

/** Faculty accents used before every faculty colour became a shade of green, maroon or grey. */
const RENAMED: Record<string, string> = { teal: 'light_green', blue: 'dark_green', coral: 'muted_maroon', gold: 'grey' };

/**
 * Rename old accent values on every faculty row (draft and published, each locale), so existing databases
 * match the schema. Does nothing once they are renamed. The website shows old and new names alike.
 */
export async function renameFacultyAccents(strapi: Core.Strapi): Promise<void> {
  for (const [from, to] of Object.entries(RENAMED)) {
    const { count } = await strapi.db.query(FACULTY).updateMany({ where: { accent: from }, data: { accent: to } });
    if (count) strapi.log.info(`[uswat] Faculty accent "${from}" renamed to "${to}" (${count} rows)`);
  }
}
