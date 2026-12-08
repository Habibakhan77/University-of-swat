import type { getFetchClient } from '@strapi/strapi/admin';

type Get = ReturnType<typeof getFetchClient>['get'];

/** Filename from `Content-Disposition: attachment; filename="…"`. */
function filenameFrom(headers: Headers | undefined, fallback: string): string {
  const match = headers?.get('Content-Disposition')?.match(/filename="([^"]+)"/);
  return match?.[1] ?? fallback;
}

/**
 * Downloads a file from an admin route (signed in, so through Strapi's fetch client) and saves it under
 * the name the server gives, or `fallback`. Throws when the request fails.
 */
export async function downloadFile(get: Get, url: string, fallback: string): Promise<void> {
  const res = await get<Blob>(url, { responseType: 'blob' });
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = filenameFrom(res.headers as Headers | undefined, fallback);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
