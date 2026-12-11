/**
 * Constants for the site header: catalog nav, focus ring, scroll thresholds
 * and the anime season calendar shown in the utility strip.
 *
 * @module shared/components/header/constants
 */
import {
  IconFlower,
  IconLeaf,
  IconSnowflake,
  IconSun,
} from '@tabler/icons-react'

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

/** Catalog links in the main bar, in display order. */
export const HEADER_NAV = [
  { label: 'Anime', href: '/search/anime' },
  { label: 'Manga', href: '/search/manga' },
  { label: 'Music', href: '/search/music' },
  { label: 'Characters', href: '/search/characters' },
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

/** Icon of each broadcast season in the utility strip. */
export const SEASON_ICONS = {
  Winter: IconSnowflake,
  Spring: IconFlower,
  Summer: IconSun,
  Fall: IconLeaf,
} as const satisfies Record<(typeof ANIME_SEASONS)[number], unknown>

/** Languages listed in the utility strip (static; no switching yet). */
export const HEADER_LANGUAGES = ['ES', 'EN', '日本語'] as const
