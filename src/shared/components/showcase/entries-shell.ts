/**
 * Showcase entries for the components the app shell renders.
 *
 * @module shared/components/showcase/entries-shell
 */
import { AccountMenu } from '@components/account-menu'
import { Footer } from '@components/footer'
import { Header } from '@components/header'
import type { ShowcaseEntry } from './types'

/**
 * Masthead, footer, tab bar, scroll-top button and the shell's overlays.
 *
 * @remarks
 * All flagged `renderedByShell`: the page already renders them, and a second
 * instance would duplicate a document landmark.
 */
export const shellShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'header',
    title: 'Header',
    owner: 'shared',
    summary: 'Editorial masthead — the live instance is this page’s own.',
    component: Header,
    fixture: {},
    controls: [],
    renderedByShell: true,
  },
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
  {
    slug: 'footer',
    title: 'Footer',
    owner: 'shared',
    summary: 'Brand line, section links and socials — also part of the shell.',
    component: Footer,
    fixture: {},
    controls: [],
    renderedByShell: true,
  },
  {
    slug: 'quick-search',
    title: 'QuickSearch',
    owner: 'shared',
    summary:
      'Search modal opened from the header button, / or Ctrl+K — live on this page.',
    fixture: {},
    controls: [],
    renderedByShell: true,
  },
  {
    slug: 'bottom-nav',
    title: 'BottomNav',
    owner: 'shared',
    summary:
      'Mobile tab bar (below md): hides on scroll down. Resize the window to see it.',
    fixture: {},
    controls: [],
    renderedByShell: true,
  },
  {
    slug: 'scroll-top',
    title: 'ScrollTop',
    owner: 'shared',
    summary:
      'Back-to-top button with a reading-progress rail; scroll this page a viewport.',
    fixture: {},
    controls: [],
    renderedByShell: true,
  },
  {
    slug: 'modal',
    title: 'Modal',
    owner: 'shared',
    summary:
      'Native <dialog> behind every modal — the QuickSearch dialog on this page is one.',
    fixture: {},
    controls: [],
    renderedByShell: true,
  },
  {
    slug: 'navigation-progress',
    title: 'NavigationProgress',
    owner: 'shared',
    summary:
      'Top-of-viewport bar while a View Transition loads; follow any link to see it.',
    fixture: {},
    controls: [],
    renderedByShell: true,
  },
  {
    slug: 'loading-bar',
    title: 'LoadingBar',
    owner: 'shared',
    summary:
      'Indeterminate progress rule driven by scripts — live in NavigationProgress and QuickSearch.',
    fixture: {},
    controls: [],
    renderedByShell: true,
  },
]
