/**
 * Hides (unpublishes) the imported entries that publish students' or job applicants' personal data, as listed
 * by personal-data.ts. Nothing is deleted: Strapi keeps each one as a draft, and each importNote says why.
 * Uses Strapi's own document service in this process (no admin login, no API token). Safe to run again:
 * entries already hidden and notes already added are skipped.
 *
 *   node tools/wp-migrate/src/personal-data.ts        # read only: writes .cache/personal-data.json
 *   node tools/wp-migrate/src/hide-personal-data.ts   # unpublishes them; writes docs/migration/PERSONAL_DATA.md
 *
 * It boots Strapi from cms/dist (kept current by `npm run develop` or `npm run build`) without compiling or
 * starting the HTTP server, so a running Strapi dev server is not restarted. Publishing and unpublishing
 * fire the revalidate webhook, so the website drops the entries at once.
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { loadStrapi, ROOT } from "./strapi-app.ts";

const FINDINGS = join(import.meta.dirname, "..", ".cache", "personal-data.json");
/** The list of hidden entries the redirect map reads (hidden posts redirect to the News page). */
const HIDDEN_FILE = join(import.meta.dirname, "..", ".cache", "hidden-personal-data.json");
const NOTE = "Hidden: contains students'/applicants' personal data – the University should decide";

const UID = { posts: "api::post.post", jobs: "api::job.job" } as const;
type EntryType = keyof typeof UID;

interface Finding {
  kind: "students" | "applicants";
  type: EntryType;
  documentId: string;
  title: string;
  date: string;
  link: string;
  evidence: string;
  confidence: "confirmed" | "probable";
  why: string[];
  count: number | null;
}

interface Outcome extends Finding { status: "hidden now" | "already hidden" | "not found"; locales: string[] }

async function main(): Promise<void> {
  const findings = JSON.parse(await readFile(FINDINGS, "utf8")) as Finding[];
  const app = await loadStrapi();

  const outcomes: Outcome[] = [];
  let failed = 0;
  try {
    for (const f of findings) {
      const docs = app.documents(UID[f.type]);
      try {
        // Every locale of the entry (English, and Urdu where translated).
        const drafts = await docs.findMany({ filters: { documentId: f.documentId }, status: "draft", locale: "*", fields: ["importNote"] });
        const published = await docs.findMany({ filters: { documentId: f.documentId }, status: "published", locale: "*", fields: ["publishedAt"] });
        if (drafts.length === 0) {
          outcomes.push({ ...f, status: "not found", locales: [] });
          continue;
        }
        // importNote is not localized: one update writes it for every locale.
        const note = typeof drafts[0]?.importNote === "string" ? drafts[0].importNote : "";
        if (!note.includes(NOTE)) {
          await docs.update({
            documentId: f.documentId, locale: drafts[0]?.locale ?? "en", status: "draft",
            data: { importNote: note ? `${note}\n${NOTE}` : NOTE },
          });
        }
        for (const p of published) await docs.unpublish({ documentId: f.documentId, locale: p.locale ?? "en" });
        outcomes.push({
          ...f, status: published.length ? "hidden now" : "already hidden",
          locales: drafts.map((d) => d.locale ?? "en"),
        });
      } catch (err) {
        failed += 1;
        console.error(`[hide] ${f.type} ${f.documentId} "${f.title}":`, err instanceof Error ? err.message : err);
      }
    }
  } finally {
    await app.destroy();
  }

  await writeFile(HIDDEN_FILE, JSON.stringify(outcomes.filter((o) => o.status !== "not found"), null, 2));
  await writeFile(join(ROOT, "docs", "migration", "PERSONAL_DATA.md"), markdown(outcomes));
  const n = (s: Outcome["status"]): number => outcomes.filter((o) => o.status === s).length;
  console.log(`hidden now: ${n("hidden now")}; already hidden: ${n("already hidden")}; not found: ${n("not found")}; failed: ${failed}`);
  process.exit(failed ? 1 : 0);
}

function markdown(outcomes: Outcome[]): string {
  const esc = (s: string): string => s.replace(/\|/g, "\\|").replace(/\[/g, "\\[").replace(/\]/g, "\\]");
  const admin = (o: Outcome): string =>
    `http://localhost:1337/admin/content-manager/collection-types/${UID[o.type]}/${o.documentId}?plugins%5Bi18n%5D%5Blocale%5D=en`;
  const table = (kind: Finding["kind"]): string => {
    const rows = outcomes.filter((o) => o.kind === kind).sort((a, b) => a.date.localeCompare(b.date));
    return `| Date | Title (opens in the admin panel) | Type | Personal data shown | Rows / CNICs | Evidence | Status | Old page |
|---|---|---|---|---|---|---|---|
${rows.map((o) => `| ${o.date} | [${esc(o.title)}](${admin(o)}) | ${o.type === "posts" ? "News post" : "Job"} | ${o.why.join(", ")} | ${o.count ?? "–"} | ${o.confidence === "probable" ? "**Probable:** " : ""}${esc(o.evidence)} | ${o.status === "not found" ? "**not found**" : "Hidden (draft)"} | [link](${o.link}) |`).join("\n")}`;
  };
  const count = (k: Finding["kind"]): number => outcomes.filter((o) => o.kind === k).length;
  const hidden = outcomes.filter((o) => o.status !== "not found").length;
  return `# Personal data in the imported posts: hidden until the University decides

Updated ${new Date().toISOString().slice(0, 10)} by \`node tools/wp-migrate/src/hide-personal-data.ts\`
(the list comes from \`node tools/wp-migrate/src/personal-data.ts\`, which only reads).

The old website published lists of named people: students' merit lists, exam and GAT results, scholarship and
laptop lists, and lists of job applicants, many with roll numbers, marks, father's names or CNIC numbers.
The import copied these as they were. **${hidden} of ${outcomes.length} entries are now hidden** (unpublished):
Strapi keeps each one as a draft, nothing is deleted, and each entry's *Import note* says
"${NOTE}".

- On the website they no longer appear. Their old addresses on uswat.edu.pk redirect to the News page.
- **The University should decide** for each one: publish it again (open the admin link, press **Publish**),
  keep it hidden, or delete it. Showing only recent lists, or lists without CNIC and father's names, are
  other options.
- Running the script again is safe: entries already hidden are skipped. If an editor publishes one again
  on purpose, running the script again would hide it again, so remove it from the list first (or don't rerun).

How an entry was found:
- **Confirmed:** the names are in the post's text (a table with a column such as "Roll No"), or in an attached
  PDF (at least 3 CNIC numbers, or two different person columns and at least 10 numbered rows). Blank
  application forms are not counted.
- **Probable:** the title says it is a list of people, and the list is shown as images or a scanned PDF
  without text, which were not read. They are hidden too, to be safe.
- Posts that only announce a result without names, and tender results (companies, not people), are not listed.

The admin links use the local address; on the server use the same path on the site's address.

## Students (${count("students")})

${table("students")}

## Job applicants (${count("applicants")})

${table("applicants")}
`;
}

main().catch((err: unknown) => {
  console.error("[hide] Failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
