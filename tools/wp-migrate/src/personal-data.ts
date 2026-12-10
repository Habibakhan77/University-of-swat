/**
 * Lists imported entries that publish students' or job applicants' personal data (names with roll numbers,
 * marks, father's names, CNICs): merit lists, exam/GAT results, scholarship and laptop lists, "provisional
 * status of applicants". Read only: it changes nothing in Strapi. Output: .cache/personal-data.json (the list
 * hide-personal-data.ts hides) and .cache/PERSONAL_DATA-check.md; the final list is docs/migration/PERSONAL_DATA.md
 *
 *   npm i --prefix tools/wp-migrate          # once: unpdf (Mozilla pdf.js) reads the downloaded PDFs
 *   node tools/wp-migrate/src/personal-data.ts
 *
 * Evidence, strongest first: the list is in the post's text; the list is in an attached PDF (every PDF is read, its text
 * read from the copy phase B downloaded); the post is a list published as images (linked to the old site,
 * not downloaded, so not read: "probable"). Posts that only announce a result without names are not listed.
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import { getAll, getFile, setOffline } from "./http.ts";
import { htmlToBlocks, type Inline, type Block } from "./html-blocks.ts";
import { STRAPI_URL } from "./strapi.ts";
import { POSTS_PATH, type WpPost, isPdf, plainText, uploadLinks } from "./wp.ts";

const STATE_FILE = join(import.meta.dirname, "..", ".cache", "import-state.json");

/** Titles worth a closer look. */
const LIST_TITLE = /result|merit|provisional|selected|short\s*-?list|award list|\bgat\b|entry test|admission list|waiting list|candidates|successful|list of|status of applicants|recommended|laptop|scholarship|interview|written test|roll/i;
/** Column headings of a list of people. */
const PERSON_HEADER = /roll\s*(no|number|#)|father'?s?\s*name|f\/name|marks\s*obtained|obtained\s*marks|total\s*marks|\bcnic\b|reg(istration)?\.?\s*(no|number)|\baggregate\b|merit\s*(no|position|score)|name of (the )?(candidate|student|applicant)|candidate'?s? name|student'?s? name|applicant'?s? name/i;
/** A job, not studies. */
const JOB = /position|post of|\bposts?\b|\bbps\b|clerk|lecturer|professor|assistant|officer|fixed pay|project position|faculty|driver|naib qasid|sweeper|cleaner|electrician|fitter|auditor|engineer|registrar|director|analyst|walk.?in interview|recruit|appointment/i;
/** A title that says the post is a list of people (stricter than LIST_TITLE: no "interview", "laptop"...). */
const LIST_IMAGES_TITLE = /merit list|list of (the )?(selected|successful|short-?listed|eligible|qualified|candidates|students|applicants|hafiz)|result|selected|provisional|waiting list|recommended|short\s*-?list|status of applicants|award list/i;
/** The same headings, by kind, to count how many different person columns a PDF has. */
const PERSON_COLUMNS: Array<[string, RegExp]> = [
  ["name", /s\.?\s*no\.?\s+(full\s+)?name\b|name of (the )?(candidate|student|applicant)|(candidate|student|applicant)'?s? name|full name/i],
  ["father's name", /father'?s?\s*name|f\/name/i],
  ["roll no", /roll\s*(no|number|#)/i],
  ["registration no", /reg(istration)?\.?\s*(no|number)/i],
  ["marks", /marks\s*obtained|obtained\s*marks|total\s*marks|test marks|\baggregate\b/i],
  ["merit", /merit\s*(no|position|score)/i],
  ["CNIC", /\bcnic\b/i],
];
/** Pakistani CNIC numbers, with or without dashes. */
const CNIC = /\b\d{5}-?\d{7}-?\d\b/g;

type Kind = "students" | "applicants";
interface Finding {
  kind: Kind;
  type: string;
  documentId: string;
  title: string;
  date: string;
  link: string;
  evidence: string;
  confidence: "confirmed" | "probable";
  existing: boolean;
  /** What personal data the list shows: names, father's name, roll no, marks, CNIC... */
  why: string[];
  /** Rows (text list, numbered PDF rows) or CNIC numbers found; null when not read. */
  count: number | null;
}

interface Evidence { text: string; why: string[]; count: number }

/** The kinds of person columns a text shows ("name" is implied: these are lists of named people). */
function personColumns(text: string): string[] {
  const found = PERSON_COLUMNS.filter(([, re]) => re.test(text)).map(([label]) => label);
  return found.includes("name") ? found : ["name", ...found];
}

interface StateEntry { wpId: number; type: string; documentId: string; existing: boolean }

function inlineText(n: Inline): string {
  return n.type === "text" ? n.text : n.children.map(inlineText).join("");
}
function blockText(b: Block): string {
  return b.type === "list" ? b.children.map((li) => li.children.map(inlineText).join("")).join(" ") : b.children.map(inlineText).join("");
}

/** "scanned" when the PDF has no text layer (a scanned image), so it could not be read. */
async function pdfEvidence(url: string): Promise<Evidence | "scanned" | null> {
  let file: string;
  try {
    const dl = await getFile(url); // offline: only files phase B downloaded
    if (!dl.ok) return null;
    file = dl.file;
  } catch {
    return null;
  }
  try {
    const pdf = await getDocumentProxy(new Uint8Array(await readFile(file)));
    const { text } = await extractText(pdf, { mergePages: true });
    if (text.replace(/\s/g, "").length < 50) return "scanned";
    // Blank application forms ("Father's Name ________") ask for the same things a list shows.
    if ((text.match(/_{5,}/g) ?? []).length >= 5) return null;
    const cnics = (text.match(CNIC) ?? []).length;
    // So do blank bank challans (fee deposit slips), printed in three copies without underscores.
    if (/challan|deposit slip|bank copy/i.test(text) && cnics === 0) return null;
    if (cnics >= 3) {
      const why = personColumns(text);
      return { text: `PDF lists people (${cnics} CNIC numbers)`, why: why.includes("CNIC") ? why : [...why, "CNIC"], count: cnics };
    }
    // A list's column headings: at least two different kinds (one word like "CNIC" also appears in adverts).
    const columns = PERSON_COLUMNS.filter(([, re]) => re.test(text)).map(([label]) => label);
    // A filled-in list: many lines that start with a serial number.
    const numbered = text.split("\n").filter((l) => /^\s*\d{1,4}[\s.)]/.test(l)).length;
    return columns.length >= 2 && numbered >= 10
      ? { text: `PDF lists people (columns ${columns.join(", ")}; ${numbered} numbered rows)`, why: personColumns(text), count: numbered }
      : null;
  } catch {
    return null;
  }
}

async function main(): Promise<void> {
  setOffline(true);
  const posts = await getAll<WpPost>(POSTS_PATH);
  const byId = new Map(posts.map((p) => [p.id, p]));
  const state = JSON.parse(await readFile(STATE_FILE, "utf8")) as { entries: Record<string, StateEntry> };
  const findings: Finding[] = [];
  const announcedOnly: string[] = [];
  let pdfsMissing = 0;

  for (const entry of Object.values(state.entries)) {
    const post = byId.get(entry.wpId);
    if (!post || entry.type === "tenders") continue; // tender results list companies, not people
    const title = plainText(post.title.rendered);
    const lines = htmlToBlocks(post.content.rendered).map(blockText);
    const rows = lines.filter((l) => (l.match(/\|/g) ?? []).length >= 2);
    const header = rows.map((l) => l.match(PERSON_HEADER)?.[0]).find(Boolean); // a heading inside the table
    const titled = LIST_TITLE.test(title);
    const listTitle = LIST_IMAGES_TITLE.test(title);

    let evidence: Evidence | null = null;
    let confidence: Finding["confidence"] = "confirmed";
    if (rows.length >= 3 && (header || listTitle)) {
      const text = `List in the text (${rows.length} rows${header ? `, column "${header.trim()}"` : ""})`;
      evidence = { text, why: personColumns(rows.join("\n")), count: rows.length };
    }
    let scanned = 0;
    if (!evidence) {
      // Every PDF is read, whatever the title says: some lists hide behind titles like "Hafiz e Quran Test".
      for (const url of uploadLinks(post.content.rendered).filter(isPdf)) {
        const found = await pdfEvidence(url);
        if (found === null && !(await getFile(url).then((d) => d.ok).catch(() => false))) pdfsMissing += 1;
        if (found === "scanned") scanned += 1;
        else if (found) {
          evidence = found;
          break;
        }
      }
    }
    if (!evidence && scanned && listTitle) {
      evidence = { text: `Scanned PDF${scanned > 1 ? "s" : ""} (no text to read); the title says it is a list`, why: ["names (not read)"], count: 0 };
      confidence = "probable";
    }
    const images = (post.content.rendered.match(/<img\b/gi) ?? []).length;
    if (!evidence && images && listTitle) {
      evidence = { text: `List published as ${images} image${images > 1 ? "s" : ""} (on the old site; not read)`, why: ["names (not read)"], count: 0 };
      confidence = "probable";
    }
    if (!evidence) {
      if (titled) announcedOnly.push(`${post.date.slice(0, 10)} ${title}`);
      continue;
    }
    findings.push({
      kind: JOB.test(title) || entry.type === "jobs" ? "applicants" : "students",
      type: entry.type, documentId: entry.documentId, title, date: post.date.slice(0, 10), link: post.link,
      evidence: evidence.text, confidence, existing: entry.existing,
      why: evidence.why, count: confidence === "probable" ? null : evidence.count,
    });
  }

  const uid: Record<string, string> = { posts: "api::post.post", jobs: "api::job.job" };
  const adminLink = (f: Finding): string =>
    `${STRAPI_URL}/admin/content-manager/collection-types/${uid[f.type]}/${f.documentId}?plugins%5Bi18n%5D%5Blocale%5D=en`;
  const esc = (s: string): string => s.replace(/\|/g, "\\|").replace(/\[/g, "\\[").replace(/\]/g, "\\]");
  const table = (kind: Kind): string => {
    const rows = findings.filter((f) => f.kind === kind).sort((a, b) => a.date.localeCompare(b.date));
    return `${rows.length} entries (${rows.filter((r) => r.confidence === "confirmed").length} confirmed, ${rows.filter((r) => r.confidence === "probable").length} probable).

| Date | Title (opens in the admin panel) | Evidence | Old page |
|---|---|---|---|
${rows.map((f) => `| ${f.date} | [${esc(f.title)}](${adminLink(f)})${f.existing ? " *(was in Strapi before the import)*" : ""} | ${f.confidence === "probable" ? "**Probable:** " : ""}${esc(f.evidence)} | [link](${f.link}) |`).join("\n")}`;
  };

  const md = `# Personal data in the imported posts: the University should decide before going live

Generated ${new Date().toISOString().slice(0, 10)} by \`node tools/wp-migrate/src/personal-data.ts\` (read only).

The old website published lists of named people: students' merit lists, exam and GAT results, scholarship and
laptop lists, and lists of job applicants. Many include roll numbers, marks, father's names or CNIC numbers.
The import copied these posts as they were, and they are **published** on the new site.

**Decision needed before going live:** keep them public, unpublish them (Strapi keeps them as drafts; nothing is
deleted), or keep only the recent ones. To unpublish one, open its admin link below and press **Unpublish**.
The links use the local address (${STRAPI_URL}); on the server, use the same path on the site's address
(for example \`https://uswat.edu.pk/admin/...\`).

How an entry was found:
- **Confirmed:** the names are in the post's text (a table with a column such as "Roll No", or under a list
  title), or in an attached PDF, read from the copy phase B downloaded. Every PDF attached to a post is read,
  whatever its title. A PDF counts when it has at least 3 CNIC numbers, or two different person columns (such as "Roll
  No" and "Father Name") and at least 10 numbered rows. Blank application forms are not counted.
- **Probable:** the title says it is a list of people, and the list is shown as images or as a scanned PDF
  without text. These were not read.
- Posts that only announce a result without names are not listed (${announcedOnly.length} checked).
  Tender results list companies, not people, so they are not listed.${pdfsMissing ? `\n- ${pdfsMissing} PDF links could not be read (not downloaded, e.g. missing on the old site).` : ""}

## Students (${findings.filter((f) => f.kind === "students").length})

${table("students")}

## Job applicants (${findings.filter((f) => f.kind === "applicants").length})

${table("applicants")}

<details><summary>Checked and not listed: ${announcedOnly.length} posts with a list-like title but no names found</summary>

${announcedOnly.sort().map((t) => `- ${esc(t)}`).join("\n")}

</details>
`;
  await writeFile(join(import.meta.dirname, "..", ".cache", "PERSONAL_DATA-check.md"), md);
  // The list hide-personal-data reads (git-ignored cache, like the import state).
  await writeFile(join(import.meta.dirname, "..", ".cache", "personal-data.json"), JSON.stringify(findings, null, 2));
  const count = (k: Kind, c: string): number => findings.filter((f) => f.kind === k && f.confidence === c).length;
  console.log(`students: ${count("students", "confirmed")} confirmed + ${count("students", "probable")} probable; applicants: ${count("applicants", "confirmed")} confirmed + ${count("applicants", "probable")} probable; announced only: ${announcedOnly.length}; unreadable PDF links: ${pdfsMissing}`);
}

main().catch((err: unknown) => {
  console.error("[personal-data] Failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
