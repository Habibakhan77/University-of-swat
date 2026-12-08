/**
 * One-off: puts each department's official Objectives / Aims (data/department-objectives.ts, word for word
 * from uswat.edu.pk) into the new Department fields `objectives` and `objectivesSourceUrl`.
 *
 *   npm run department-objectives
 *
 * Both fields are shared by every language (the official text is not translated), so they are written to
 * every row of the department: draft and published, English and Urdu. Nothing else changes and nothing is
 * published, so an editor's unpublished edits stay unpublished. A department whose objectives an editor
 * already filled in is left alone. Run again safely: it only fills empty fields.
 */
import type { Core } from '@strapi/strapi';
import { DEPARTMENT_OBJECTIVES, type ObjectivesBlock } from './data/department-objectives';

const DEPARTMENT = 'api::department.department';
const log = (msg: string) => console.log(`[objectives] ${msg}`);

type Text = { type: 'text'; text: string };
type Block =
  | { type: 'paragraph'; children: Text[] }
  | { type: 'heading'; level: 3; children: Text[] }
  | { type: 'list'; format: 'unordered'; children: Array<{ type: 'list-item'; children: Text[] }> };

const text = (t: string): Text[] => [{ type: 'text', text: t }];

/** Paragraphs and bullet lists as Strapi blocks; a line break inside a paragraph starts a new paragraph. */
function toBlocks(sections: Array<{ heading: string; blocks: ObjectivesBlock[] }>): Block[] {
  const out: Block[] = [];
  for (const section of sections) {
    // A page with one heading: the website's section title stands for it. With several (DCST: "Aims",
    // "Objective"), each keeps its own heading as published.
    if (sections.length > 1) out.push({ type: 'heading', level: 3, children: text(section.heading) });
    for (const b of section.blocks) {
      if (b.type === 'li') {
        const last = out.at(-1);
        const item = { type: 'list-item' as const, children: text(b.text) };
        if (last?.type === 'list') last.children.push(item);
        else out.push({ type: 'list', format: 'unordered', children: [item] });
      } else {
        for (const line of b.text.split('\n').map((l) => l.trim()).filter(Boolean)) {
          out.push({ type: 'paragraph', children: text(line) });
        }
      }
    }
  }
  return out;
}

export async function runDepartmentObjectives(strapi: Core.Strapi): Promise<void> {
  let filled = 0;
  for (const [slug, entry] of Object.entries(DEPARTMENT_OBJECTIVES)) {
    const rows = (await strapi.db.query(DEPARTMENT).findMany({
      where: { slug },
      select: ['id', 'documentId', 'objectives'],
    })) as Array<{ id: number; documentId: string; objectives: unknown[] | null }>;
    if (!rows.length) {
      log(`${slug}: department not found; skipped`);
      continue;
    }
    if (rows.some((r) => Array.isArray(r.objectives) && r.objectives.length)) {
      log(`${slug}: already has objectives; unchanged`);
      continue;
    }
    const documentIds = [...new Set(rows.map((r) => r.documentId))];
    await strapi.db.query(DEPARTMENT).updateMany({
      where: { documentId: { $in: documentIds } },
      data: { objectives: toBlocks(entry.sections), objectivesSourceUrl: entry.source },
    });
    filled++;
    log(`${slug}: ${entry.sections.map((s) => s.heading).join(' + ')} (${rows.length} rows)`);
  }
  log(`Done: ${filled} of ${Object.keys(DEPARTMENT_OBJECTIVES).length} departments filled.`);
}
