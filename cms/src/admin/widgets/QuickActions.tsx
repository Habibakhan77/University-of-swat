import type { ComponentType, CSSProperties, ReactNode, SVGProps } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { createGlobalStyle, styled } from 'styled-components';
import { useAuth } from '@strapi/strapi/admin';
import { Typography } from '@strapi/design-system';
import { Bell, Book, Calendar, ExternalLink, FilePdf, Feather, House, Images, Message, Pencil, User, CheckCircle } from '@strapi/icons';
import { websiteUrl } from '../login/login';
import { POST_CATEGORY_PARAM } from '../fields/post-category-prefill';
import { useDashboard } from './api';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

interface Action {
  key: string;
  label: string;
  icon: Icon;
  /** Admin route, or a full URL when `external`. */
  to: string;
  external?: boolean;
  /** Green button for "add" actions; grey card with a maroon icon for the rest. */
  primary?: boolean;
}

const LOCALE = 'plugins[i18n][locale]=en';
const create = (uid: string, extra = '') => `/content-manager/collection-types/${uid}/create?${LOCALE}${extra}`;
const postOf = (category: 'news' | 'announcement' | 'event') =>
  create('api::post.post', `&${POST_CATEGORY_PARAM}=${category}`);

/**
 * WordPress-style shortcuts at the top of the dashboard, so editors don't have to find things in the menu.
 * Only the buttons the signed-in user may use are shown: each one is checked against their admin
 * permissions (the same ones Strapi enforces on the server), so nothing here grants access.
 */
export function QuickActions() {
  const permissions = useAuth('QuickActions', (state) => state.permissions);
  const { data } = useDashboard();

  const can = (action: string, subject: string) =>
    permissions.some((p) => p.action === `plugin::content-manager.explorer.${action}` && p.subject === subject);

  const actions: Action[] = [];
  const role = data?.role;

  if (role === 'faculty') {
    // A teacher edits their own profile and adds publications; nothing else.
    if (data && data.role === 'faculty' && data.profile) {
      actions.push({ key: 'profile', label: 'Edit my profile', icon: User, to: data.profile.editUrl });
    }
    if (can('create', 'api::publication.publication')) {
      actions.push({ key: 'publication', label: 'Add publication', icon: Book, to: create('api::publication.publication'), primary: true });
    }
  } else {
    if (can('create', 'api::post.post')) {
      actions.push(
        { key: 'news', label: 'Add news', icon: Feather, to: postOf('news'), primary: true },
        { key: 'notice', label: 'Add notice / alert', icon: Bell, to: postOf('announcement'), primary: true },
        { key: 'event', label: 'Add event', icon: Calendar, to: postOf('event'), primary: true },
      );
    }
    // University albums for the Media Cell and Super Admins; a department's own gallery for Department Editors.
    if (can('create', 'api::gallery-album.gallery-album')) {
      actions.push({ key: 'gallery', label: 'Upload photos (Gallery)', icon: Images, to: create('api::gallery-album.gallery-album'), primary: true });
    } else if (can('create', 'api::gallery-item.gallery-item')) {
      actions.push({ key: 'gallery', label: 'Upload photos (Gallery)', icon: Images, to: create('api::gallery-item.gallery-item'), primary: true });
    }
    if (can('create', 'api::download.download')) {
      actions.push({ key: 'download', label: 'Add download (PDF)', icon: FilePdf, to: create('api::download.download'), primary: true });
    }
    if (can('update', 'api::homepage.homepage')) {
      actions.push({ key: 'homepage', label: 'Edit homepage', icon: House, to: `/content-manager/single-types/api::homepage.homepage?${LOCALE}` });
    }
    if (can('update', 'api::welcome-popup.welcome-popup')) {
      actions.push({ key: 'welcome', label: 'Welcome popup', icon: Message, to: `/content-manager/single-types/api::welcome-popup.welcome-popup?${LOCALE}` });
    }
    if (can('update', 'api::admissions-page.admissions-page')) {
      actions.push({ key: 'admissions', label: 'Edit admissions page', icon: CheckCircle, to: `/content-manager/single-types/api::admissions-page.admissions-page?${LOCALE}` });
    }
    if (data && data.role === 'department-editor' && data.departments.length === 1) {
      actions.push({ key: 'department', label: 'Edit my department', icon: Pencil, to: data.departments[0].editUrl });
    }
  }
  actions.push({ key: 'site', label: 'View website', icon: ExternalLink, to: websiteUrl(), external: true });

  return (
    <Fit>
      <FullWidthWidget />
      <Grid style={{ '--count': actions.length } as CSSProperties}>
        {actions.map((a) => (
          <li key={a.key}>
            <Tile action={a} />
          </li>
        ))}
      </Grid>
    </Fit>
  );
}

/** Strapi's id for this widget: `global::` + the id registered in app.tsx. */
const WIDGET_UID = 'global::uswat-quick-actions';
const widget = `[data-strapi-widget-id="${WIDGET_UID}"]`;
/** The widget's cell in the dashboard grid (a direct child of the grid). */
const cell = `[data-strapi-grid-container] > div > div:has(${widget})`;

/**
 * Strapi gives every widget a fixed-height (261px) scrolling body and a half-width cell by default. This
 * one is always full width and only as tall as its buttons, whatever layout the user saved. Strapi's
 * drag-to-resize handle beside it is hidden: the handle is the next sibling in the grid that is not a
 * widget. Loaded only while the widget is on the page.
 */
const FullWidthWidget = createGlobalStyle`
  ${cell} {
    grid-column: 1 / -1 !important;
  }

  ${cell} + div:not(:has([data-strapi-widget-id])) {
    display: none !important;
  }

  ${widget} main {
    height: auto !important;
    overflow: visible !important;
  }
`;

function Tile({ action }: { action: Action }) {
  const { icon: Glyph, label, primary = false } = action;
  const body: ReactNode = (
    <>
      <IconDisc $primary={primary} aria-hidden>
        <Glyph width="1.8rem" height="1.8rem" />
      </IconDisc>
      <Typography variant="omega" fontWeight="bold" textColor={primary ? 'neutral0' : 'primary600'}>
        {primary && label.startsWith('Add') ? `+ ${label}` : label}
      </Typography>
      {action.external ? (
        <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
          (opens in a new tab)
        </span>
      ) : null}
    </>
  );
  return action.external ? (
    <TileLink as="a" href={action.to} target="_blank" rel="noopener noreferrer" $primary={primary}>
      {body}
    </TileLink>
  ) : (
    <TileLink as={RouterLink} to={action.to} $primary={primary}>
      {body}
    </TileLink>
  );
}

/** Measures the space the buttons have, for the container query below. */
const Fit = styled.div`
  width: 100%;
  container: quick-actions / inline-size;
`;

/**
 * Compact tiles (icon above the label). Desktop: every button in one row. Narrower: as many as fit
 * per row (three on a phone), wrapping evenly.
 */
const Grid = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(9.6rem, 1fr));
  gap: ${({ theme }) => theme.spaces[2]};
  margin: 0;
  padding: 0;
  list-style: none;

  @container quick-actions (min-width: 72rem) {
    grid-template-columns: repeat(var(--count), minmax(0, 1fr));
  }
`;

/**
 * Green button (#EEF0EF text on #004225, 10.2:1) or grey card with green text (9:1) and a maroon icon.
 * A visible focus ring in green, offset so it shows on both.
 */
const TileLink = styled.a<{ $primary: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spaces[2]};
  min-height: 8.8rem;
  height: 100%;
  padding: ${({ theme }) => `${theme.spaces[3]} ${theme.spaces[2]}`};
  text-align: center;
  overflow-wrap: anywhere;
  border: 1px solid ${({ theme, $primary }) => ($primary ? theme.colors.primary600 : theme.colors.neutral200)};
  border-radius: 0.8rem;
  background: ${({ theme, $primary }) => ($primary ? theme.colors.primary600 : theme.colors.neutral100)};
  text-decoration: none;
  transition:
    background-color 0.15s,
    border-color 0.15s;

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary600};
    background: ${({ theme, $primary }) => ($primary ? theme.colors.primary700 : theme.colors.primary100)};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary600};
    outline-offset: 2px;
  }
`;

const IconDisc = styled.span<{ $primary: boolean }>`
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 3.2rem;
  height: 3.2rem;
  border-radius: 50%;
  background: ${({ theme, $primary }) => ($primary ? 'rgb(238 240 239 / 0.16)' : theme.colors.alternative100)};

  svg path {
    fill: ${({ theme, $primary }) => ($primary ? theme.colors.neutral0 : theme.colors.alternative600)};
  }
`;
