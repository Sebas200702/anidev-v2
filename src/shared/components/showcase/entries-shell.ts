/**
 * Showcase entries for the components the app shell renders.
 *
 * @module shared/components/showcase/entries-shell
 */
import { AccountMenu } from '@components/account-menu'
import { Footer } from '@components/footer'
import { Header } from '@components/header'
import type { ShowcaseEntry } from './types'

/** An entry the shell already renders: listed in the index, never mounted a second time. */
const shellEntry = (
  slug: string,
  title: string,
  summary: string,
  component?: ShowcaseEntry['component']
): ShowcaseEntry => ({
  slug,
  title,
  owner: 'shared',
  summary,
  ...(component ? { component } : {}),
  fixture: {},
  controls: [],
  renderedByShell: true,
})

/**
 * Masthead, footer, tab bar, scroll-top button and the shell's overlays.
 *
 * @remarks
 * All flagged `renderedByShell`: the page already renders them, and a second
 * instance would duplicate a document landmark.
 */
export const shellShowcaseEntries: readonly ShowcaseEntry[] = [
  shellEntry(
    'header',
    'Header',
    'Editorial masthead — the live instance is this page’s own.',
    Header
  ),
  {
    slug: 'account-menu',
    title: 'AccountMenu',
    owner: 'shared',
    summary:
      'Header menu: a signed-in user, or the local profile of a visitor.',
    component: AccountMenu,
    fixture: {
      name: 'Hana Sato',
      email: 'hana@example.com',
      returnTo: '/',
    },
    controls: [
      { name: 'guest', label: 'Local profile (no account)', kind: 'boolean' },
      { name: 'name', label: 'Name', kind: 'text' },
      { name: 'email', label: 'Email', kind: 'text' },
      { name: 'avatar', label: 'Avatar', kind: 'text' },
      { name: 'canVerifyEmail', label: 'Can verify email', kind: 'boolean' },
    ],
  },
  shellEntry(
    'footer',
    'Footer',
    'Brand line, section links and socials — also part of the shell.',
    Footer
  ),
  shellEntry(
    'quick-search',
    'QuickSearch',
    'Search modal opened from the header button, / or Ctrl+K — live on this page.'
  ),
  shellEntry(
    'bottom-nav',
    'BottomNav',
    'Mobile tab bar (below md): hides on scroll down. Resize the window to see it.'
  ),
  shellEntry(
    'scroll-top',
    'ScrollTop',
    'Back-to-top button with a reading-progress rail; scroll this page a viewport.'
  ),
  shellEntry(
    'modal',
    'Modal',
    'Native <dialog> behind every modal — the QuickSearch dialog on this page is one.'
  ),
  shellEntry(
    'navigation-progress',
    'NavigationProgress',
    'Top-of-viewport bar while a View Transition loads; follow any link to see it.'
  ),
  shellEntry(
    'loading-bar',
    'LoadingBar',
    'Indeterminate progress rule driven by scripts — live in NavigationProgress and QuickSearch.'
  ),
]
