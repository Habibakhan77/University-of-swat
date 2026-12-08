import { Link as RouterLink } from 'react-router-dom';
import { Widget } from '@strapi/strapi/admin';
import { Badge, Box, Divider, Flex, Typography } from '@strapi/design-system';
import { websiteUrl } from '../login/login';
import { POST_CATEGORY_PARAM } from '../fields/post-category-prefill';
import type { DepartmentCard, DepartmentEditorData } from './api';
import { useHealthReport, type HealthRow } from './health';
import { CONTENT_HEALTH_PATH } from './NeedsAttention';
import { ActionLink, Checklist, ExternalAction, HealthBadge, SectionLabel, Stat, StatGrid } from './parts';

const LOCALE = 'plugins[i18n][locale]=en';
const POSTS = '/content-manager/collection-types/api::post.post';
const addPost = (category: 'news' | 'event') => `${POSTS}/create?${LOCALE}&${POST_CATEGORY_PARAM}=${category}`;
/** The posts list filtered to one category (the editor only ever sees their own department's posts). */
const postsOf = (category: 'news' | 'event') => `${POSTS}?filters[$and][0][category][$eq]=${category}&page=1&${LOCALE}`;

/** The department's own content-health row, from the same report as the Content health page. */
function HealthLine({ row }: { row: HealthRow | undefined }) {
  if (!row) return null;
  return (
    <Box padding={3} hasRadius background="neutral100" borderColor="neutral200">
      <Flex gap={3} alignItems="flex-start" wrap="wrap">
        <SectionLabel>Content health</SectionLabel>
        <HealthBadge health={row.health} />
        <Typography variant="omega" textColor="neutral800" style={{ flex: '1 1 20rem' }}>
          {row.reasons.length ? row.reasons.join('; ') : 'Nothing to fix.'}
        </Typography>
        <RouterLink to={CONTENT_HEALTH_PATH} style={{ textDecoration: 'none' }}>
          <Typography variant="pi" fontWeight="bold" textColor="primary600">
            Details
          </Typography>
        </RouterLink>
      </Flex>
    </Box>
  );
}

function Department({ d, health }: { d: DepartmentCard; health: HealthRow | undefined }) {
  const preview = d.publicPath ? `${websiteUrl().replace(/\/$/, '')}${d.publicPath}` : null;
  return (
    <Flex direction="column" alignItems="stretch" gap={3}>
      <Flex justifyContent="space-between" gap={2} wrap="wrap" alignItems="flex-start">
        <Flex direction="column" alignItems="flex-start">
          <Typography variant="delta" tag="h3">
            {d.name} dashboard
          </Typography>
          {d.faculty ? (
            <Typography variant="pi" textColor="neutral600">
              {d.faculty}
            </Typography>
          ) : null}
        </Flex>
        <Flex gap={2}>
          {d.isActive ? <Badge active>On the website</Badge> : <Badge>Hidden (inactive)</Badge>}
          <ActionLink to={d.editUrl}>Edit department page</ActionLink>
        </Flex>
      </Flex>

      <Flex gap={2} wrap="wrap">
        <ActionLink to={addPost('news')} primary>
          + Add news
        </ActionLink>
        <ActionLink to={addPost('event')} primary>
          + Add event
        </ActionLink>
        <ActionLink to={d.links.facultyMembers}>Manage faculty</ActionLink>
        {preview ? <ExternalAction href={preview}>Preview department page</ExternalAction> : null}
      </Flex>

      <StatGrid columns={3}>
        <Stat label="Faculty members" value={d.counts.facultyMembers} to={d.links.facultyMembers} />
        <Stat label="Programs" value={d.counts.programs} to={d.links.programs} />
        <Stat label="News" value={d.news} to={postsOf('news')} />
        <Stat label="Events" value={d.events} to={postsOf('event')} />
        <Stat label="Publications" value={d.counts.publications} to={d.links.publications} />
        <Stat label="Labs & facilities" value={d.counts.labs} to={d.links.labs} />
      </StatGrid>

      <HealthLine row={health} />

      <Typography variant="pi" textColor={d.pendingDrafts ? 'neutral800' : 'neutral600'}>
        {d.pendingDrafts
          ? `${d.pendingDrafts} ${d.pendingDrafts === 1 ? 'entry has' : 'entries have'} unpublished changes.`
          : 'Everything is published.'}
      </Typography>

      {d.awaitingApproval.length ? (
        <Flex direction="column" alignItems="stretch" gap={1}>
          <SectionLabel>Publications waiting for your approval ({d.awaitingApproval.length})</SectionLabel>
          {d.awaitingApproval.slice(0, 5).map((p) => (
            <Flex key={p.editUrl} justifyContent="space-between" gap={2} wrap="wrap">
              <Typography variant="omega">
                {p.title}
                {p.by ? ` (${p.by})` : ''}
              </Typography>
              <ActionLink to={p.editUrl}>Review and publish</ActionLink>
            </Flex>
          ))}
          {d.awaitingApproval.length > 5 ? (
            <Flex>
              <ActionLink to={d.links.publications}>See all {d.awaitingApproval.length} in Publications</ActionLink>
            </Flex>
          ) : null}
        </Flex>
      ) : null}

      <SectionLabel>Department page</SectionLabel>
      <Checklist items={d.checklist} />
    </Flex>
  );
}

/**
 * Department Editor: "<Department> dashboard" with the six counts, the four main buttons, the department's
 * own content-health row, publications to approve and what the department page still lacks.
 */
export function MyDepartment({ data }: { data: DepartmentEditorData }) {
  const { report } = useHealthReport();
  if (!data.departments.length) {
    return <Widget.NoData>You are not assigned to a department yet. Ask a Super Admin to assign you.</Widget.NoData>;
  }
  return (
    <Flex direction="column" alignItems="stretch" gap={4}>
      {data.departments.map((d, i) => (
        <Flex key={d.documentId} direction="column" alignItems="stretch" gap={4}>
          {i > 0 ? <Divider /> : null}
          <Department d={d} health={report?.rows.find((r) => r.documentId === d.documentId)} />
        </Flex>
      ))}
    </Flex>
  );
}
