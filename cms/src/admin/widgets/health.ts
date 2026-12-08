import { useCallback, useEffect, useState } from 'react';
import { useFetchClient } from '@strapi/strapi/admin';
import { websiteUrl } from '../login/login';

/** Shapes returned by GET /uswat/content-health (cms/src/bootstrap/content-health.ts). */

export type Health = 'green' | 'amber' | 'red';

export interface HealthRow {
  documentId: string;
  name: string;
  slug: string;
  publicPath: string | null;
  faculty: number;
  withoutPhoto: number;
  withoutInterests: number;
  programs: number;
  newsRecent: number;
  lastNews: string | null;
  publications: number;
  lastUpdated: string | null;
  health: Health;
  reasons: string[];
  editUrl: string;
}

export interface HealthReport {
  scope: 'university' | 'department';
  generatedAt: string;
  newsMonths: number;
  rows: HealthRow[];
  csvFilename: string;
  xlsxFilename: string;
}

export type HealthError = 'forbidden' | 'failed';

function errorStatus(err: unknown): number {
  if (typeof err !== 'object' || err === null) return 0;
  if ('status' in err) return Number((err as { status: unknown }).status) || 0;
  if ('response' in err) return errorStatus((err as { response: unknown }).response);
  return 0;
}

/** The signed-in user's content-health report (scoped on the server); `reload` refetches. */
export function useHealthReport() {
  const { get } = useFetchClient();
  const [report, setReport] = useState<HealthReport | null>(null);
  const [error, setError] = useState<HealthError | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await get<HealthReport>('/uswat/content-health');
      setReport(res.data);
      setError(null);
    } catch (err) {
      setError(errorStatus(err) === 403 ? 'forbidden' : 'failed');
    } finally {
      setLoading(false);
    }
  }, [get]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { report, error, loading, reload };
}

/** Dates as "8 Dec 2026", in Pakistan time. */
export function shortDate(iso: string | null): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' }).format(new Date(iso));
}

/** A department's public page (English) on the website, or null when its faculty has no slug. */
export function publicUrl(row: Pick<HealthRow, 'publicPath'>): string | null {
  return row.publicPath ? `${websiteUrl().replace(/\/$/, '')}${row.publicPath}` : null;
}
