/**
 * The comparable form of an address on the old WordPress site, used as the "old path" of an Old Website Redirect.
 * Shared by the proxy (frontend/src/proxy.ts) and the script that builds the map
 * (tools/wp-migrate/src/redirects.ts), so both always agree. No imports: Node runs it from the script as is.
 *
 *   /2019/09/Provisional-Status/   → /2019/09/provisional-status
 *   /?p=83  /index.php?p=83        → /?p=83         (also ?page_id= and ?cat=)
 *   /%D9%88%D9%86...               → the decoded Urdu slug
 */
const QUERY_IDS = ["p", "page_id", "cat"] as const;

export function legacyKey(pathname: string, search: URLSearchParams): string {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // Malformed escapes: compare the raw path.
  }
  path = path.toLowerCase().replace(/\/{2,}/g, "/").replace(/\/+$/, "") || "/";
  if (path === "/" || path === "/index.php") {
    for (const key of QUERY_IDS) {
      const id = search.get(key);
      if (id && /^\d+$/.test(id)) return `/?${key}=${id}`;
    }
    return "/";
  }
  return path;
}

/**
 * Addresses only the old WordPress site had. One of these with no redirect goes to the "This page has moved"
 * page; any other unknown address shows the normal 404.
 */
export function looksLikeOldAddress(key: string): boolean {
  return (
    key.startsWith("/?") ||
    /^\/\d{4}\/\d{2}(\/|$)/.test(key) ||
    /^\/(wp-content|wp-includes|category|tag|author|feed|index\.php)(\/|$)/.test(key) ||
    /\/feed$/.test(key)
  );
}
