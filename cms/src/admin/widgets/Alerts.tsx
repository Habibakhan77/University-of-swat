import { useEffect, useState } from 'react';
import { useFetchClient, Widget } from '@strapi/strapi/admin';
import { Badge, Flex, Typography } from '@strapi/design-system';
import { ActionLink, SectionLabel, Stat, StatGrid } from './parts';

/** Shape of GET /uswat/alerts (cms/src/bootstrap/alerts.ts). */
interface AlertsData {
  categories: Array<{ key: string; label: string; count: number }>;
  recent: Array<{
    id: number;
    notice: string;
    category: string;
    department: string | null;
    recipients: number;
    status: string;
    sentAt: string;
  }>;
  emailOn: boolean;
  canPreview: boolean;
}

export const formatTime = (value: string) =>
  new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

/** Subscribers per category and the last five alerts. The server scopes the numbers; no emails or phones here. */
export function Alerts() {
  const { get } = useFetchClient();
  const [data, setData] = useState<AlertsData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let live = true;
    get<AlertsData>('/uswat/alerts')
      .then((res) => live && setData(res.data))
      .catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, [get]);

  if (error) return <Widget.Error>Could not load the alerts.</Widget.Error>;
  if (!data) return <Widget.Loading />;
  return (
    <Flex direction="column" alignItems="stretch" gap={4}>
      <SectionLabel>Confirmed subscribers</SectionLabel>
      {data.categories.length ? (
        <StatGrid columns={3}>
          {data.categories.map((c) => (
            <Stat key={c.key} label={c.label} value={c.count} />
          ))}
        </StatGrid>
      ) : (
        <Typography variant="omega">You are not assigned to a department yet.</Typography>
      )}
      <SectionLabel>Last 5 alerts</SectionLabel>
      {data.recent.length ? (
        <Flex tag="ul" direction="column" alignItems="stretch" gap={3}>
          {data.recent.map((a) => (
            <Flex tag="li" key={a.id} direction="column" alignItems="flex-start" gap={1}>
              <Typography variant="omega" fontWeight="semiBold">
                {a.notice}
              </Typography>
              <Typography variant="pi" textColor="neutral600">
                {[a.category, a.department, formatTime(a.sentAt), `${a.recipients} ${a.recipients === 1 ? 'recipient' : 'recipients'}`]
                  .filter(Boolean)
                  .join(' · ')}
              </Typography>
              <Badge>{a.status}</Badge>
            </Flex>
          ))}
        </Flex>
      ) : (
        <Typography variant="omega" textColor="neutral600">
          No alerts yet. Publish a post with an alert category to send one.
        </Typography>
      )}
      <Flex justifyContent="space-between" gap={2} wrap="wrap">
        <Typography variant="pi" textColor="neutral600">
          {data.emailOn ? 'Email is on.' : 'Preview mode: no SMTP server is set, so nothing is sent.'} SMS is coming soon.
        </Typography>
        {data.canPreview ? <ActionLink to="/uswat-alerts">Open messages</ActionLink> : null}
      </Flex>
    </Flex>
  );
}
