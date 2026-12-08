/**
 * WordPress post HTML → Strapi "blocks" (rich text). No dependencies: a small tag walker that keeps
 * paragraphs, headings, lists, bold/italic/underline and links. Everything else is simplified:
 * - images are gathered into one closing line, "Photos on the old website: Photo 1, Photo 2", linking to the
 *   original files (not downloaded); embedded videos become a link where they were;
 * - table cells are joined with " | ", one paragraph per row;
 * - scripts, styles and forms are dropped.
 */
import { OLD_SITE } from "./http.ts";
import { decodeEntities, plainText } from "./wp.ts";

export interface TextNode {
  type: "text";
  text: string;
  bold?: true;
  italic?: true;
  underline?: true;
}
export interface LinkNode {
  type: "link";
  url: string;
  children: TextNode[];
}
export type Inline = TextNode | LinkNode;
export interface ListItem {
  type: "list-item";
  children: Inline[];
}
export type Block =
  | { type: "paragraph"; children: Inline[] }
  | { type: "heading"; level: 2 | 3 | 4; children: Inline[] }
  | { type: "list"; format: "ordered" | "unordered"; children: ListItem[] };

const BLOCK_TAGS = new Set(["p", "div", "section", "article", "blockquote", "figure", "figcaption", "tr",
  "table", "tbody", "thead", "header", "footer", "center", "pre", "address", "hr"]);
const SKIP_TAGS = new Set(["script", "style", "noscript", "form", "select", "button", "svg", "template"]);

function absolute(url: string): string {
  const u = url.trim();
  if (u.startsWith("//")) return `https:${u}`;
  if (u.startsWith("/")) return `${OLD_SITE}${u}`;
  return u;
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  if (!m) return null;
  return plainText(m[1] ?? m[2] ?? m[3] ?? "");
}

function fileName(url: string): string {
  const last = url.split(/[?#]/)[0]?.split("/").pop() ?? url;
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

export function htmlToBlocks(html: string): Block[] {
  const blocks: Block[] = [];
  let inline: Inline[] = [];
  let heading: 2 | 3 | 4 | null = null;
  const lists: Array<{ format: "ordered" | "unordered"; items: ListItem[] }> = [];
  let item: Inline[] | null = null;
  let bold = 0;
  let italic = 0;
  let underline = 0;
  let link: LinkNode | null = null;
  let skip = 0;
  let cellOpen = false;
  const photos: string[] = [];

  const target = (): Inline[] => item ?? inline;

  const addText = (raw: string): void => {
    const text = decodeEntities(raw).replace(/[\s ]+/g, " ");
    if (!text) return;
    const node: TextNode = { type: "text", text };
    if (bold) node.bold = true;
    if (italic) node.italic = true;
    if (underline) node.underline = true;
    const into = link ? link.children : target();
    const prev = into[into.length - 1];
    if (prev && prev.type === "text" && prev.bold === node.bold && prev.italic === node.italic && prev.underline === node.underline) {
      prev.text += node.text;
    } else {
      into.push(node);
    }
  };

  /** Trims the outer whitespace of a run of inline nodes; [] when nothing visible is left. */
  const clean = (nodes: Inline[]): Inline[] => {
    const first = nodes[0];
    if (first?.type === "text") first.text = first.text.trimStart();
    const last = nodes[nodes.length - 1];
    if (last?.type === "text") last.text = last.text.trimEnd();
    const out = nodes.filter((n) => (n.type === "text" ? n.text !== "" : n.children.length > 0));
    return out.some((n) => n.type === "link" || n.text.trim() !== "") ? out : [];
  };

  const flush = (): void => {
    const children = clean(inline);
    inline = [];
    if (children.length) {
      blocks.push(heading ? { type: "heading", level: heading, children } : { type: "paragraph", children });
    }
    heading = null;
  };

  const endItem = (): void => {
    const list = lists[lists.length - 1];
    if (item && list) {
      const children = clean(item);
      if (children.length) list.items.push({ type: "list-item", children });
    }
    item = null;
  };

  const mediaLink = (label: string, url: string): void => {
    const node: LinkNode = { type: "link", url: absolute(url), children: [{ type: "text", text: label }] };
    if (item) {
      item.push(node);
    } else {
      flush();
      blocks.push({ type: "paragraph", children: [node] });
    }
  };

  for (const token of html.split(/(<[^>]*>)/)) {
    if (!token) continue;
    if (!token.startsWith("<")) {
      if (!skip) addText(token);
      continue;
    }
    if (token.startsWith("<!--")) continue;
    const m = token.match(/^<\s*(\/)?\s*([a-zA-Z0-9]+)/);
    if (!m) continue;
    const closing = Boolean(m[1]);
    const tag = (m[2] ?? "").toLowerCase();

    if (SKIP_TAGS.has(tag)) {
      if (!token.endsWith("/>")) skip += closing ? -1 : 1;
      skip = Math.max(skip, 0);
      continue;
    }
    if (skip) continue;

    if (/^h[1-6]$/.test(tag)) {
      flush();
      if (!closing) {
        const level = Number(tag[1]);
        heading = level <= 2 ? 2 : level === 3 ? 3 : 4;
      }
      continue;
    }
    if (tag === "ul" || tag === "ol") {
      if (!closing) {
        if (lists.length === 0) flush();
        else endItem(); // a nested list continues the outer one
        lists.push({ format: tag === "ol" ? "ordered" : "unordered", items: [] });
      } else {
        endItem();
        const done = lists.pop();
        const parent = lists[lists.length - 1];
        if (done && parent) parent.items.push(...done.items);
        else if (done && done.items.length) blocks.push({ type: "list", format: done.format, children: done.items });
      }
      continue;
    }
    if (tag === "li") {
      endItem();
      if (!closing && lists.length) item = [];
      continue;
    }
    if (tag === "strong" || tag === "b") bold = Math.max(bold + (closing ? -1 : 1), 0);
    else if (tag === "em" || tag === "i") italic = Math.max(italic + (closing ? -1 : 1), 0);
    else if (tag === "u") underline = Math.max(underline + (closing ? -1 : 1), 0);
    else if (tag === "a") {
      if (!closing) {
        const href = attr(token, "href");
        // Only real addresses: the old posts also contain pasted browser-only links (blob:…) that never worked.
        const url = href ? absolute(href) : "";
        link = /^(https?:|mailto:|tel:)/i.test(url) ? { type: "link", url, children: [] } : null;
      } else if (link) {
        if (link.children.length === 0 || link.children.every((c) => c.text.trim() === "")) {
          link.children = [{ type: "text", text: fileName(link.url) }];
        }
        target().push(link);
        link = null;
      }
    } else if (tag === "br") {
      if (item) addText(" ");
      else if (!link) flush();
    } else if (tag === "img" && !closing) {
      const src = attr(token, "src");
      // An image inside a link (e.g. a thumbnail of a PDF) is represented by the link itself.
      const url = src ? absolute(src) : "";
      if (/^https?:/i.test(url) && !link && !photos.includes(url)) photos.push(url);
    } else if (tag === "iframe" && !closing) {
      const src = attr(token, "src");
      if (src) mediaLink(`Video: ${absolute(src)}`, src);
    } else if (tag === "td" || tag === "th") {
      if (!closing) {
        if (cellOpen) addText(" | ");
        cellOpen = true;
      }
    } else if (BLOCK_TAGS.has(tag)) {
      if (tag === "tr" || tag === "table") cellOpen = false;
      if (!item) flush();
    }
  }
  endItem();
  while (lists.length) {
    const done = lists.pop();
    if (done?.items.length) blocks.push({ type: "list", format: done.format, children: done.items });
  }
  flush();
  if (photos.length) {
    const children: Inline[] = [{ type: "text", text: "Photos on the old website: " }];
    photos.forEach((url, i) => {
      if (i) children.push({ type: "text", text: ", " });
      children.push({ type: "link", url, children: [{ type: "text", text: `Photo ${i + 1}` }] });
    });
    blocks.push({ type: "paragraph", children });
  }
  return blocks;
}
