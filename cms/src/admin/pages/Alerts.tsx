import { useEffect, useState, type ReactNode } from 'react';
import { styled } from 'styled-components';
import { Layouts, Page, useFetchClient } from '@strapi/strapi/admin';
import { Accordion, Badge, Box, EmptyStateLayout, Flex, Typography } from '@strapi/design-system';
import { formatTime } from '../widgets/Alerts';

/** Shape of GET /uswat/alerts/messages (cms/src/bootstrap/alerts.ts, Super Admins only). */
interface Entry {
  id: number;
  notice: string;
  category: string;
  department: string | null;
  recipients: number;
  status: string;
  sentAt: string;
  messages: Array<{ to: string; subject: string; text: string }>;
}
interface MessagesData {
  emailOn: boolean;
  entries: Entry[];
}

/** Underlined and in the theme's link colour, readable in light and dark mode. */
const MessageLink = styled.a`
  color: ${({ theme }) => theme.colors.primary600};
  word-break: break-all;
`;

/** Links in the message become clickable, so a preview can be followed like the real email. */
function withLinks(text: string): ReactNode[] {
  return text.split(/(https?:\/\/\S+)/).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <MessageLink key={i} href={part} target="_blank" rel="noopener noreferrer">
        {part}
      </MessageLink>
    ) : (
      part
    ),
  );
}

function Messages() {
  const { get } = useFetchClient();
  const [data, setData] = useState<MessagesData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let live = true;
    get<MessagesData>('/uswat/alerts/messages')
      .then((res) => live && setData(res.data))
      .catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, [get]);

  if (error) return <Page.Error />;
  if (!data) return <Page.Loading />;
  if (!data.entries.length) return <EmptyStateLayout content="No alerts yet. Publish a post with an alert category to send one." />;
  return (
    <Accordion.Root>
      {data.entries.map((e) => (
        <Accordion.Item key={e.id} value={String(e.id)}>
          <Accordion.Header>
            <Accordion.Trigger>
              {[e.notice, e.category, e.department, formatTime(e.sentAt), `${e.recipients} ${e.recipients === 1 ? 'recipient' : 'recipients'}`, e.status]
                .filter(Boolean)
                .join(' · ')}
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content>
            <Flex direction="column" alignItems="stretch" gap={4} padding={4}>
              {e.messages.length ? (
                e.messages.map((m, i) => (
                  <Box key={i} padding={4} hasRadius background="neutral100" borderColor="neutral200">
                    <Flex justifyContent="space-between" gap={2} wrap="wrap">
                      <Typography variant="omega" fontWeight="bold">
                        To: {m.to}
                      </Typography>
                      <Badge>{e.status}</Badge>
                    </Flex>
                    <Typography variant="omega" tag="p">
                      Subject: {m.subject}
                    </Typography>
                    {/* dir="auto": Urdu messages read right to left. */}
                    <Box paddingTop={3} dir="auto" style={{ whiteSpace: 'pre-wrap', unicodeBidi: 'plaintext' }}>
                      <Typography variant="omega">{withLinks(m.text)}</Typography>
                    </Box>
                  </Box>
                ))
              ) : (
                <Typography variant="omega">No message text is kept for this entry.</Typography>
              )}
            </Flex>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

/** The last 50 Alert log entries with the messages kept in preview mode. */
export default function AlertsPage() {
  return (
    <Page.Main>
      <Page.Title>Alerts</Page.Title>
      <Layouts.Header
        title="Alerts"
        subtitle="Messages marked “preview (not sent)” were not emailed, because no SMTP server is set. They contain private links: keep them to yourself."
      />
      <Layouts.Content>
        <Messages />
      </Layouts.Content>
    </Page.Main>
  );
}
