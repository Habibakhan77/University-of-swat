import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Flex, LinkButton, Typography } from '@strapi/design-system';
import { CheckCircle, WarningCircle } from '@strapi/icons';
import type { CheckItem } from './api';

/**
 * A number with a label, optionally linking to the list it counts. A grey card (the page grey, inside the
 * lighter widget panel) with a border, the number in British Racing Green (9:1 on the grey).
 */
export function Stat({ label, value, hint, to }: { label: string; value: number; hint?: string; to?: string }) {
  const body = (
    <Box padding={3} hasRadius background="neutral100" borderColor="neutral200" height="100%">
      <Typography variant="beta" tag="p" textColor="primary600">
        {value.toLocaleString('en')}
      </Typography>
      <Typography variant="pi" fontWeight="semiBold" textColor="neutral800">
        {label}
      </Typography>
      {hint ? (
        <Typography variant="pi" textColor="neutral600" tag="p">
          {hint}
        </Typography>
      ) : null}
    </Box>
  );
  return to ? (
    <RouterLink to={to} style={{ textDecoration: 'none', display: 'block', height: '100%' }}>
      {body}
    </RouterLink>
  ) : (
    body
  );
}

export function StatGrid({ children, columns = 3 }: { children: ReactNode; columns?: number }) {
  return (
    <Box style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: 8 }}>{children}</Box>
  );
}

/** Done / missing list, missing items first. */
export function Checklist({ items }: { items: CheckItem[] }) {
  const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done));
  return (
    <Flex tag="ul" direction="column" alignItems="stretch" gap={1}>
      {sorted.map((item) => (
        <Flex tag="li" key={item.key} gap={2}>
          {item.done ? (
            <CheckCircle fill="success600" aria-hidden width="1.4rem" height="1.4rem" />
          ) : (
            <WarningCircle fill="warning600" aria-hidden width="1.4rem" height="1.4rem" />
          )}
          <Typography variant="omega" textColor={item.done ? 'neutral600' : 'neutral800'}>
            {item.label}
            <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
              {item.done ? ' (done)' : ' (missing)'}
            </span>
          </Typography>
        </Flex>
      ))}
    </Flex>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Typography variant="sigma" textColor="neutral600" tag="h3">
      {children}
    </Typography>
  );
}

/** A small button that navigates inside the admin panel. */
export function ActionLink({ to, children, primary = false }: { to: string; children: ReactNode; primary?: boolean }) {
  return (
    <LinkButton tag={RouterLink} to={to} size="S" variant={primary ? 'default' : 'tertiary'}>
      {children}
    </LinkButton>
  );
}

/**
 * Green / amber / red pill. Fixed colours (the theme's "warning" is grey, not amber), the same fills as
 * the Excel export, readable in light and dark mode: text 7:1 or better on its own background.
 */
const HEALTH_COLOURS = {
  red: { background: '#fbe4e4', color: '#912018', dot: '#b42318' },
  amber: { background: '#fdf1d8', color: '#6b4200', dot: '#b97700' },
  green: { background: '#d9e8dc', color: '#245533', dot: '#2d6a3e' },
} as const;

export function HealthBadge({ health }: { health: keyof typeof HEALTH_COLOURS }) {
  const c = HEALTH_COLOURS[health];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '2px 10px',
        borderRadius: 999,
        background: c.background,
        color: c.color,
        fontSize: '1.2rem',
        fontWeight: 700,
        lineHeight: 1.6,
        whiteSpace: 'nowrap',
      }}
    >
      <span aria-hidden style={{ width: 8, height: 8, borderRadius: '50%', background: c.dot }} />
      {health === 'red' ? 'Red' : health === 'amber' ? 'Amber' : 'Green'}
    </span>
  );
}
