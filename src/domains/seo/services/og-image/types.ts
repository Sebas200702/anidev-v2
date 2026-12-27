/**
 * Shapes shared by the Open Graph card pipeline.
 *
 * @module domains/seo/services/og-image/types
 */
import type { OgSection } from '@seo/constants/og-image'

/**
 * Frame of the card art: `poster` (2:3 covers), `portrait` (3:4
 * characters), `round` (people photos, framed 3:4 as well), `square` (song
 * covers), `logo` (contained on a plate), `logo-art` (a stored logo on the mid-gray
 * plate), `brand` (the AniDev lockup).
 */
export type OgShape =
  'poster' | 'portrait' | 'round' | 'square' | 'logo' | 'logo-art' | 'brand'

/** Figure of the stat box (`EntityStat` of the page). */
export interface OgStat {
  label: string
  value: string
  note?: string
  /** Draws the warning star before the value (scores). */
  isScore?: boolean
}

/** Everything the template needs to draw one card. */
export interface OgCard {
  section: OgSection | 'default'
  /** Kicker above the title, the page's own (`TV · Spring 1998 · …`). */
  kicker: string
  title: string
  /** Line under the title (page subtitle, or the facts joined). */
  subtitle?: string
  /** Short facts; the subtitle falls back to them. */
  facts: readonly string[]
  /** Active tab id; `undefined` is the overview. */
  tab?: string
  /** Long label of the active tab (the blue chip above the title). */
  tabLabel?: string
  /** Data URI of the art, cropped to its frame; `null` draws a plate. */
  poster: string | null
  shape: OgShape
  /** Data URI of the blurred backdrop (banner or art); `null` draws none. */
  backdrop?: string | null
  /** Genre chips beside the stat box (overview only). */
  genres?: readonly string[]
  /** Stat box of the overview. */
  stat?: OgStat
  /** Tab-specific detail (avatars, figure, songs). */
  extra?: OgExtra
}

/** One theme row of a songs detail. */
export interface OgSong {
  badge: 'OP' | 'ED'
  title: string
  artist: string
}

/** Tab-specific detail of a card; each one degrades to nothing. */
export type OgExtra =
  | { kind: 'avatars'; images: readonly string[]; label: string }
  | { kind: 'numeral'; value: string; label: string; note?: string }
  | { kind: 'disc'; value: string; label: string }
  | { kind: 'songs'; songs: readonly OgSong[]; label: string }

/** Hooks of the card service. */
export interface OgImageHooks {
  /** Called once when a card has to be rendered (spend the miss budget). */
  onCacheMiss?: () => Promise<void>
}
