/**
 * Types of the player page layout.
 *
 * @module domains/player/components/player-page-layout/types
 */

/** One step of the page trail; the last one is the current page. */
export interface Crumb {
  label: string
  href?: string
  titleEnglish?: string | null
  titleJapanese?: string | null
}

/** A crumb ready to render. */
export interface TrailCrumb {
  label: string
  href?: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  isCurrent: boolean
}
