import { Link as RouterLink } from 'react-router-dom';
import { Widget } from '@strapi/strapi/admin';
import { Flex, Typography } from '@strapi/design-system';
import { useHealthReport } from './health';
import { ActionLink, HealthBadge } from './parts';

/** Path of the Content health page (registered in app.tsx). */
export const CONTENT_HEALTH_PATH = '/uswat-content-health';

/**
 * Super Admin and Media Cell: the five departments with the worst content health, each with its reasons
 * and a link to its page in the Content Manager, and a link to the full table.
 */
export function NeedsAttention() {
  const { report, error } = useHealthReport();
  if (error) return <Widget.Error>Could not load content health.</Widget.Error>;
  if (!report) return <Widget.Loading />;
  const worst = report.rows.filter((r) => r.health !== 'green').slice(0, 5);
  if (!worst.length) return <Widget.NoData>Every department is green: nothing needs attention.</Widget.NoData>;
  return (
    <Flex direction="column" alignItems="stretch" gap={3}>
      <Flex tag="ol" direction="column" alignItems="stretch" gap={3}>
        {worst.map((r) => (
          <Flex tag="li" key={r.documentId} gap={3} alignItems="flex-start">
            <HealthBadge health={r.health} />
            <Flex direction="column" alignItems="flex-start" gap={0}>
              <RouterLink to={r.editUrl} style={{ textDecoration: 'none' }}>
                <Typography variant="omega" fontWeight="bold" textColor="primary600">
                  {r.name}
                </Typography>
              </RouterLink>
              <Typography variant="pi" textColor="neutral600">
                {r.reasons.slice(0, 3).join('; ')}
                {r.reasons.length > 3 ? ` (+${r.reasons.length - 3} more)` : ''}
              </Typography>
            </Flex>
          </Flex>
        ))}
      </Flex>
      <Flex justifyContent="flex-end">
        <ActionLink to={CONTENT_HEALTH_PATH}>See all {report.rows.length} departments</ActionLink>
      </Flex>
    </Flex>
  );
}
