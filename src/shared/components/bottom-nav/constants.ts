/**
 * Constants of the mobile tab bar: scroll thresholds and its items.
 *
 * @module shared/components/bottom-nav/constants
 * @remarks
 * Free of component imports: the client script reads it.
 */
import type { NavIconName } from '@components/nav-icon/constants'

/** Scroll offset (px) under which the bar is always shown. */
export const BOTTOM_NAV_REVEAL_AT = 64

/** Downward travel (px) that hides a shown bar. */
export const BOTTOM_NAV_HIDE_DISTANCE = 24

/** Upward travel (px) that brings a hidden bar back. */
export const BOTTOM_NAV_SHOW_DISTANCE = 12

/** One tab: a link, or the button that opens the quick search. */
export type BottomNavItem =
  | {
      kind: 'link'
      label: string
      icon: NavIconName
      href: string
      /** Path prefixes under which the tab reads as current. */
      match: readonly string[]
      /** Match only the exact path (Home). */
      exact?: boolean
    }
  | { kind: 'search'; label: string; icon: NavIconName }

/** Tabs in display order. */
export const BOTTOM_NAV_ITEMS: readonly BottomNavItem[] = [
  {
    kind: 'link',
    label: 'Home',
    icon: 'home',
    href: '/',
    match: ['/'],
    exact: true,
  },
  {
    kind: 'link',
    label: 'Anime',
    icon: 'anime',
    href: '/search/anime',
    match: ['/search/anime', '/anime'],
  },
  {
    kind: 'link',
    label: 'Manga',
    icon: 'manga',
    href: '/search/manga',
    match: ['/search/manga', '/manga'],
  },
  {
    kind: 'link',
    label: 'Music',
    icon: 'music',
    href: '/search/music',
    match: ['/search/music', '/music', '/artist'],
  },
  { kind: 'search', label: 'Search', icon: 'search' },
]
