import { Widget } from '@strapi/strapi/admin';
import { styled } from 'styled-components';
import { Badge, Box, Flex, Typography } from '@strapi/design-system';
import { Book, ExternalLink, Feather, User } from '@strapi/icons';
import { websiteUrl } from '../login/login';
import { FIELD_PARAM } from '../fields/field-focus';
import type { FacultyData } from './api';
import { shortDate } from './health';
import { ActionLink, Checklist, SectionLabel, Stat, StatGrid } from './parts';
import { ActionTiles, type Action } from './QuickActions';

const site = (path: string) => `${websiteUrl().replace(/\/$/, '')}${path}`;

const visuallyHidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' } as const;

/** Full-width progress bar (Strapi's ProgressBar is a fixed 7.8rem). Green fill, 9:1 on the grey track. */
const Track = styled.div`
  height: 0.8rem;
  border-radius: 999px;
  overflow: hidden;
  background: ${({ theme }) => theme.colors.neutral200};

  > div {
    height: 100%;
    border-radius: inherit;
    background: ${({ theme }) => theme.colors.primary600};
  }
`;

function Meter({ value, label }: { value: number; label: string }) {
  return (
    <Track role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </Track>
  );
}

/**
 * Faculty Member "My portal": a welcome, their numbers, four big buttons (edit profile, add a publication,
 * add research interests, preview the public profile), what the profile still lacks, and the latest
 * notices of their department. Everything comes from GET /uswat/dashboard, scoped to the signed-in teacher.
 */
export function MyPortal({ data }: { data: FacultyData }) {
  const { profile, publications, notices = [] } = data;
  if (!profile || !publications) {
    return <Widget.NoData>Your login is not linked to a faculty profile yet. Ask a Super Admin to link it.</Widget.NoData>;
  }
  const join = profile.editUrl.includes('?') ? '&' : '?';
  const actions: Action[] = [
    { key: 'profile', label: 'Edit my profile', icon: User, to: profile.editUrl, primary: true },
    { key: 'publication', label: 'Add a publication', icon: Book, to: publications.createUrl, primary: true },
    { key: 'interests', label: 'Add my research interests', icon: Feather, to: `${profile.editUrl}${join}${FIELD_PARAM}=researchInterests`, primary: true },
  ];
  if (profile.publicPath) {
    actions.push({ key: 'preview', label: 'Preview my public profile', icon: ExternalLink, to: site(profile.publicPath), external: true });
  }

  return (
    <Flex direction="column" alignItems="stretch" gap={5}>
      <Flex justifyContent="space-between" gap={2} wrap="wrap" alignItems="flex-start">
        <Flex direction="column" alignItems="flex-start" gap={1}>
          <Typography variant="beta" tag="h2">
            Welcome, {profile.name}
          </Typography>
          {profile.department ? (
            <Typography variant="omega" textColor="neutral600">
              {profile.department}
            </Typography>
          ) : null}
        </Flex>
        {profile.isPlaceholder ? <Badge>Placeholder profile</Badge> : null}
      </Flex>

      <ActionTiles actions={actions} label="My portal actions" />
      {!profile.publicPath ? (
        <Typography variant="pi" textColor="neutral600">
          Your public profile appears on the website once it is published.
        </Typography>
      ) : null}

      <StatGrid columns={4}>
        <Stat label="Publications" value={publications.total} to={publications.listUrl} />
        <Stat label="On the website" value={publications.published} />
        <Stat label="Waiting for approval" value={publications.pending} hint="your Department Editor publishes them" />
        <Stat label="Research interests" value={profile.researchInterests.length} />
      </StatGrid>

      <Box style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(28rem, 1fr))', gap: 24 }}>
        <Flex direction="column" alignItems="stretch" gap={3}>
          <Flex justifyContent="space-between">
            <SectionLabel>Profile completeness</SectionLabel>
            <Typography variant="omega" fontWeight="bold">
              {profile.completeness}%
            </Typography>
          </Flex>
          <Meter value={profile.completeness} label={`Profile ${profile.completeness}% complete`} />
          <Checklist items={profile.checklist} />
          {profile.researchInterests.length ? (
            <>
              <SectionLabel>My research interests</SectionLabel>
              <Flex gap={2} wrap="wrap" tag="ul">
                {profile.researchInterests.map((t) => (
                  <li key={t}>
                    <Badge>{t}</Badge>
                  </li>
                ))}
              </Flex>
            </>
          ) : null}
        </Flex>

        <Flex direction="column" alignItems="stretch" gap={3}>
          <SectionLabel>Latest notices of my department</SectionLabel>
          {notices.length ? (
            <Flex tag="ul" direction="column" alignItems="stretch" gap={2}>
              {notices.map((n) => (
                <li key={`${n.title}-${n.date ?? ''}`}>
                  <Flex direction="column" alignItems="flex-start">
                    {n.publicPath ? (
                      <a href={site(n.publicPath)} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                        <Typography variant="omega" fontWeight="semiBold" textColor="primary600">
                          {n.title}
                        </Typography>
                        <span style={visuallyHidden}> (opens in a new tab)</span>
                      </a>
                    ) : (
                      <Typography variant="omega" fontWeight="semiBold">
                        {n.title}
                      </Typography>
                    )}
                    {n.date ? (
                      <Typography variant="pi" textColor="neutral600">
                        {shortDate(n.date)}
                      </Typography>
                    ) : null}
                  </Flex>
                </li>
              ))}
            </Flex>
          ) : (
            <Typography variant="pi" textColor="neutral600">
              No notices from your department yet.
            </Typography>
          )}

          <SectionLabel>My latest publications</SectionLabel>
          {publications.latest.length ? (
            <Flex tag="ul" direction="column" alignItems="stretch" gap={1}>
              {publications.latest.map((p) => (
                <li key={p.editUrl}>
                  <Typography variant="omega">
                    {p.title}
                    {p.year ? ` (${p.year})` : ''}
                  </Typography>
                </li>
              ))}
            </Flex>
          ) : (
            <Typography variant="pi" textColor="neutral600">
              No publications yet. Add your journal articles, books and conference papers. Your Department Editor approves them before they appear on the website.
            </Typography>
          )}
          <Flex>
            <ActionLink to={publications.listUrl}>All my publications</ActionLink>
          </Flex>
        </Flex>
      </Box>
    </Flex>
  );
}
