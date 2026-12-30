/**
 * Constants of the mobile tab bar: scroll thresholds and its items.
 *
 * @module shared/components/bottom-nav/constants
 * @remarks
 * Free of component imports: the client script reads it.
 */
import type { NavIconName } from '@components/nav-icon/constants'
import type { bottomNavMessages } from './messages'

/** Scroll offset (px) under which the bar is always shown. */
export const BOTTOM_NAV_REVEAL_AT = 64

/** Downward travel (px) that hides a shown bar. */
export const BOTTOM_NAV_HIDE_DISTANCE = 24

/** Upward travel (px) that brings a hidden bar back. */
export const BOTTOM_NAV_SHOW_DISTANCE = 12

/** One tab. The search lives in the header at every width. */
export interface BottomNavItem {
  /** English text, the key of its translations. */
  label: keyof typeof bottomNavMessages.all.en
  icon: NavIconName
  href: string
  /** Path prefixes under which the tab reads as current. */
  match: readonly string[]
  /** Match only the exact path (Home). */
  exact?: boolean
}

/** Tabs in display order. */
export const BOTTOM_NAV_ITEMS: readonly BottomNavItem[] = [
  {
    label: 'Home',
    icon: 'home',
    href: '/',
    match: ['/'],
    exact: true,
  },
  {
    label: 'Anime',
    icon: 'anime',
    href: '/anime',
    match: ['/search/anime', '/anime'],
  },
  {
    label: 'Manga',
    icon: 'manga',
    href: '/manga',
    match: ['/search/manga', '/manga'],
  },
  {
    label: 'Music',
    icon: 'music',
    href: '/music',
    match: ['/search/music', '/music', '/artist'],
  },
  {
    label: 'Calendar',
    icon: 'calendar',
    href: '/calendar',
    match: ['/calendar'],
  },
  {
    label: 'News',
    icon: 'news',
    href: '/news',
    match: ['/news'],
  },
]
