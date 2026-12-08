import { useState, type MouseEvent } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { styled } from 'styled-components';
import { Layouts, Page, useFetchClient, useNotification } from '@strapi/strapi/admin';
import { Box, Button, EmptyStateLayout, Flex, Typography } from '@strapi/design-system';
import { ArrowClockwise, Download, ExternalLink } from '@strapi/icons';
import { HealthBadge } from '../widgets/parts';
import { publicUrl, shortDate, useHealthReport, type Health, type HealthReport, type HealthRow } from '../widgets/health';
import { downloadFile } from './download';

/*
 * Content health of every department (Super Admin, Media Cell) or of the editor's own department
 * (Department Editor): GET /uswat/content-health scopes it on the server. Worst first. A click anywhere
 * on a row opens the department in the Content Manager; the name is the keyboard-reachable link.
 */

const Scroller = styled.div`
  overflow: auto;
  max-height: max(24rem, calc(100vh - 26rem));
  border: 1px solid ${({ theme }) => theme.colors.neutral150};
  border-radius: ${({ theme }) => theme.borderRadius};
  background: ${({ theme }) => theme.colors.neutral0};
  box-shadow: ${({ theme }) => theme.shadows.tableShadow};

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary600};
    outline-offset: 2px;
  }
`;

const Table = styled.table`
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 1.3rem;
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => theme.colors.neutral800};

  th,
  td {
    padding: 0.8rem 1rem;
    text-align: right;
    vertical-align: top;
    border-bottom: 1px solid ${({ theme }) => theme.colors.neutral150};
    background: ${({ theme }) => theme.colors.neutral0};
  }

  thead th {
    position: sticky;
    top: 0;
    z-index: 2;
    vertical-align: bottom;
    min-width: 6.4rem;
    max-width: 9.6rem;
    font-size: 1.1rem;
    font-weight: 600;
    line-height: 1.3;
    text-transform: uppercase;
    color: ${({ theme }) => theme.colors.neutral600};
    background: ${({ theme }) => theme.colors.neutral100};
  }

  /* Department, health and reasons read left to right. */
  th:nth-child(-n + 3),
  td:nth-child(-n + 3) {
    text-align: left;
  }
  th:first-child,
  td:first-child {
    position: sticky;
    left: 0;
    z-index: 1;
    min-width: 18rem;
    max-width: 28rem;
    box-shadow: inset -1px 0 0 ${({ theme }) => theme.colors.neutral150};
  }
  thead th:first-child {
    z-index: 3;
  }
  td:nth-child(3) {
    min-width: 22rem;
    max-width: 34rem;
  }

  tbody tr {
    cursor: pointer;
  }
  tbody tr:hover > * {
    background: ${({ theme }) => theme.colors.primary100};
  }
`;

const NameLink = styled(RouterLink)`
  color: ${({ theme }) => theme.colors.primary600};
  font-weight: 600;
  text-decoration: none;

  &:hover,
  &:focus-visible {
    text-decoration: underline;
  }
`;

const SiteLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: ${({ theme }) => theme.colors.primary600};
  font-size: 1.2rem;
  white-space: nowrap;

  svg path {
    fill: currentColor;
  }
`;

const Muted = styled.span`
  color: ${({ theme }) => theme.colors.neutral500};
`;

/** A filter chip: pressed when active. */
const Chip = styled.button<{ $active: boolean }>`
  padding: 0.4rem 1.2rem;
  border-radius: 999px;
  border: 1px solid ${({ theme, $active }) => ($active ? theme.colors.primary600 : theme.colors.neutral200)};
  background: ${({ theme, $active }) => ($active ? theme.colors.primary600 : theme.colors.neutral0)};
  color: ${({ theme, $active }) => ($active ? theme.colors.neutral0 : theme.colors.neutral800)};
  font-size: 1.3rem;
  font-weight: 600;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary600};
    outline-offset: 2px;
  }
`;

const visuallyHidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' } as const;

const n = (value: number) => (value === 0 ? <Muted>0</Muted> : value.toLocaleString('en'));

function HealthTable({ rows, newsMonths }: { rows: HealthRow[]; newsMonths: number }) {
  const navigate = useNavigate();
  // A click on the row (not on a link inside it) opens the department.
  const open = (row: HealthRow) => (event: MouseEvent<HTMLTableRowElement>) => {
    if ((event.target as HTMLElement).closest('a, button')) return;
    navigate(row.editUrl);
  };
  return (
    <Scroller tabIndex={0} role="region" aria-label="Content health table">
      <Table>
        <caption style={visuallyHidden}>Content health: one row per department, worst first</caption>
        <thead>
          <tr>
            <th scope="col">Department</th>
            <th scope="col">Health</th>
            <th scope="col">Why</th>
            <th scope="col">Faculty</th>
            <th scope="col">Without photo</th>
            <th scope="col">Without research interests</th>
            <th scope="col">Programs</th>
            <th scope="col">News (last {newsMonths} months)</th>
            <th scope="col">Latest news</th>
            <th scope="col">Publications</th>
            <th scope="col">Last updated</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const site = publicUrl(r);
            return (
              <tr key={r.documentId} onClick={open(r)}>
                <th scope="row" style={{ fontWeight: 400 }}>
                  <Flex direction="column" alignItems="flex-start" gap={1}>
                    <NameLink to={r.editUrl}>{r.name}</NameLink>
                    {site ? (
                      <SiteLink href={site} target="_blank" rel="noopener noreferrer">
                        View page <ExternalLink aria-hidden width="1rem" height="1rem" />
                        <span style={visuallyHidden}> of {r.name} (opens in a new tab)</span>
                      </SiteLink>
                    ) : null}
                  </Flex>
                </th>
                <td>
                  <HealthBadge health={r.health} />
                </td>
                <td>{r.reasons.length ? r.reasons.join('; ') : <Muted>Nothing to fix</Muted>}</td>
                <td>{n(r.faculty)}</td>
                <td>{n(r.withoutPhoto)}</td>
                <td>{n(r.withoutInterests)}</td>
                <td>{n(r.programs)}</td>
                <td>{n(r.newsRecent)}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{r.lastNews ? shortDate(r.lastNews) : <Muted>never</Muted>}</td>
                <td>{n(r.publications)}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{shortDate(r.lastUpdated)}</td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </Scroller>
  );
}

type Filter = 'all' | Health;
type Format = 'csv' | 'xlsx';

function Summary({ report, filter, setFilter }: { report: HealthReport; filter: Filter; setFilter: (f: Filter) => void }) {
  const count = (h: Health) => report.rows.filter((r) => r.health === h).length;
  const chips: Array<{ key: Filter; label: string }> = [
    { key: 'all', label: `All (${report.rows.length})` },
    { key: 'red', label: `Red (${count('red')})` },
    { key: 'amber', label: `Amber (${count('amber')})` },
    { key: 'green', label: `Green (${count('green')})` },
  ];
  return (
    <Flex gap={2} wrap="wrap" role="group" aria-label="Show departments by health">
      {chips.map((c) => (
        <Chip key={c.key} type="button" $active={filter === c.key} aria-pressed={filter === c.key} onClick={() => setFilter(c.key)}>
          {c.label}
        </Chip>
      ))}
    </Flex>
  );
}

export default function ContentHealthPage() {
  const { get } = useFetchClient();
  const { toggleNotification } = useNotification();
  const { report, error, loading, reload } = useHealthReport();
  const [filter, setFilter] = useState<Filter>('all');
  const [downloading, setDownloading] = useState<Format | null>(null);

  const download = async (format: Format) => {
    if (!report) return;
    setDownloading(format);
    try {
      // Built on the server from the same scoped data: every department of the report, whatever the filter.
      await downloadFile(get, `/uswat/content-health/${format}`, format === 'csv' ? report.csvFilename : report.xlsxFilename);
    } catch {
      toggleNotification({ type: 'danger', message: `Could not download the ${format === 'csv' ? 'CSV' : 'Excel'} file. Please try again.` });
    } finally {
      setDownloading(null);
    }
  };

  if (loading && !report && !error) return <Page.Loading />;

  if (error === 'forbidden') {
    return (
      <Page.Main>
        <Page.Title>Content health</Page.Title>
        <Layouts.Header title="Content health" />
        <Layouts.Content>
          <EmptyStateLayout content="Content health is available to Super Admins, the Media Cell and Department Editors." />
        </Layouts.Content>
      </Page.Main>
    );
  }

  const generated = report
    ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Karachi' }).format(new Date(report.generatedAt))
    : '';
  const subtitle = report
    ? `${report.scope === 'university' ? `Every active department (${report.rows.length}), worst first` : report.rows.length === 1 ? 'Your department' : 'Your departments'} · live from Strapi · ${generated} PKT`
    : undefined;
  const canDownload = Boolean(report && report.rows.length > 0);
  const rows = report ? report.rows.filter((r) => filter === 'all' || r.health === filter) : [];

  return (
    <Page.Main aria-busy={loading}>
      <Page.Title>Content health</Page.Title>
      <Layouts.Header
        title="Content health"
        subtitle={subtitle}
        primaryAction={
          <Flex gap={2}>
            <Button variant="secondary" startIcon={<Download />} onClick={() => void download('csv')} loading={downloading === 'csv'} disabled={!canDownload || downloading !== null}>
              Download CSV
            </Button>
            <Button startIcon={<Download />} onClick={() => void download('xlsx')} loading={downloading === 'xlsx'} disabled={!canDownload || downloading !== null}>
              Download Excel (.xlsx)
            </Button>
          </Flex>
        }
        secondaryAction={
          <Button variant="tertiary" startIcon={<ArrowClockwise />} onClick={() => void reload()} loading={loading}>
            Refresh
          </Button>
        }
      />
      <Layouts.Content>
        {error === 'failed' ? (
          <EmptyStateLayout content="Could not load content health. Check that the CMS is running, then refresh." />
        ) : report && report.rows.length === 0 ? (
          <EmptyStateLayout
            content={
              report.scope === 'university'
                ? 'There are no active departments yet.'
                : 'No department is assigned to you yet. Ask a Super Admin to add your email to a department.'
            }
          />
        ) : report ? (
          <Flex direction="column" alignItems="stretch" gap={4}>
            {report.scope === 'university' ? <Summary report={report} filter={filter} setFilter={setFilter} /> : null}
            {rows.length ? (
              <HealthTable rows={rows} newsMonths={report.newsMonths} />
            ) : (
              <EmptyStateLayout content="No department has this health." />
            )}
            <Box>
              <Typography variant="pi" textColor="neutral600" tag="p">
                <strong>Red</strong>: no real faculty members listed, or no news for {report.newsMonths * 2} months or more (or ever).{' '}
                <strong>Amber</strong>: no news for {report.newsMonths} months, no programs, faculty without photos, more than half of the
                faculty without research interests, or no publications. <strong>Green</strong>: nothing to fix. Counts are published
                entries; placeholder profiles and placeholder photos do not count. Click a row to open the department. The CSV and Excel
                files contain every department of this report.
              </Typography>
            </Box>
          </Flex>
        ) : null}
      </Layouts.Content>
    </Page.Main>
  );
}
