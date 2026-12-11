/**
 * POST /api/csp-report: browsers send what the report-only Content-Security-Policy would have blocked
 * (src/lib/security-headers.ts). Each report becomes one short log line ("[csp] img-src https://… on /news"),
 * so the policy can be tightened, then enforced, from real traffic. Nothing is stored.
 *
 * Public by design, so it is cheap and bounded: bodies over 16 KB are ignored, and at most
 * LOG_LIMIT lines are logged per minute (the rest are counted and summarised).
 */
const MAX_BODY = 16 * 1024;
const LOG_LIMIT = 30;

let windowStart = 0;
let logged = 0;
let dropped = 0;

interface Violation {
  directive: string;
  blocked: string;
  page: string;
}

const text = (value: unknown) => (typeof value === "string" ? value.slice(0, 200) : "");

/** Accepts both formats: report-uri (`{"csp-report": {...}}`) and the Reporting API (`[{type, body}]`). */
function violations(payload: unknown): Violation[] {
  const items = Array.isArray(payload) ? payload : [payload];
  return items.flatMap((item): Violation[] => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    const legacy = record["csp-report"];
    if (legacy && typeof legacy === "object") {
      const r = legacy as Record<string, unknown>;
      return [{ directive: text(r["effective-directive"] ?? r["violated-directive"]), blocked: text(r["blocked-uri"]), page: text(r["document-uri"]) }];
    }
    const body = record.body;
    if (record.type === "csp-violation" && body && typeof body === "object") {
      const r = body as Record<string, unknown>;
      return [{ directive: text(r.effectiveDirective), blocked: text(r.blockedURL), page: text(r.documentURL) }];
    }
    return [];
  });
}

const pathOf = (url: string) => {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
};

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY) return new Response(null, { status: 413 });
  let payload: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return new Response(null, { status: 413 });
    payload = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }

  const now = Date.now();
  if (now - windowStart > 60_000) {
    if (dropped > 0) console.warn(`[csp] ${dropped} more report(s) in the last minute (not logged)`);
    windowStart = now;
    logged = 0;
    dropped = 0;
  }
  for (const v of violations(payload)) {
    if (logged < LOG_LIMIT) {
      logged += 1;
      console.warn(`[csp] ${v.directive || "?"} ${v.blocked || "(inline)"} on ${pathOf(v.page)}`);
    } else {
      dropped += 1;
    }
  }
  return new Response(null, { status: 204 });
}
