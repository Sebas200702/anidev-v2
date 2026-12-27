/**
 * Constants for the site header: catalog nav, focus ring, scroll thresholds
 * and the anime season calendar shown in the utility strip. Kept free of
 * component imports: the client header script reads it.
 *
 * @module layouts/components/header/constants
 */

/** Scroll offset (px) past which a full header condenses. */
export const HEADER_CONDENSE_AT = 64

/**
 * Scroll offset (px) under which a condensed header expands again. Lower than
 * {@link HEADER_CONDENSE_AT} so the height change cannot make it oscillate.
 */
export const HEADER_EXPAND_AT = 16

/**
 * Minimum scrollable distance (px) for the header to condense at all. Shorter
 * pages would lose their scroll room when the header shrinks and bounce back.
 */
export const HEADER_MIN_SCROLL_RANGE = 160

/**
 * Upper bound (px) of the height the header loses when it condenses. Condensing
 * shrinks the page's scroll range by that much, so a condensed header is judged
 * against `HEADER_MIN_SCROLL_RANGE - HEADER_MAX_SHRINK`; judging it against the
 * full minimum would flip it back to full on pages whose range sits in between,
 * which grows the range again and condenses it once more (flicker).
 */
export const HEADER_MAX_SHRINK = 96

/**
 * Catalog links in the main bar, in display order. `match` lists the path
 * prefixes under which a link reads as current.
 */
export const HEADER_NAV = [
  {
    label: 'Anime',
    href: '/anime',
    icon: 'anime',
    match: ['/anime', '/search/anime'],
  },
  {
    label: 'Manga',
    href: '/manga',
    icon: 'manga',
    match: ['/manga', '/search/manga'],
  },
  {
    label: 'Music',
    href: '/music',
    icon: 'music',
    match: ['/music', '/search/music', '/artist'],
  },
  {
    label: 'Calendar',
    href: '/calendar',
    icon: 'calendar',
    match: ['/calendar'],
  },
  { label: 'News', href: '/news', icon: 'news', match: ['/news'] },
  { label: 'AniParty', href: '/party', icon: 'party', match: ['/party'] },
] as const

/** Keyboard focus ring shared by the header's links and account button. */
export const HEADER_FOCUS_RING =
  'focus-visible:outline-focus focus-visible:outline-2 focus-visible:outline-offset-4'

/** Weeks in one broadcast season (a cour). */
export const COUR_WEEKS = 13

/** Broadcast seasons in calendar-quarter order (Jan–Mar is Winter). */
export const ANIME_SEASONS = ['Winter', 'Spring', 'Summer', 'Fall'] as const

/** Milliseconds in one week. */
export const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000

/** Languages listed in the utility strip (static; no switching yet). */
export const HEADER_LANGUAGES = ['ES', 'EN', '日本語'] as const
