/**
 * Entity data a card needs, independent of the tab.
 *
 * @module domains/seo/services/og-image/loaders/types
 */
import type { OgShape, OgSong, OgStat } from '../types'

export interface OgSource {
  title: string
  facts: string[]
  /** Kicker of the page hero; falls back to the section label. */
  kicker?: string
  /** Line under the title on the page (Latin script only: no CJK font). */
  subtitle?: string
  /** Stat box of the page hero. */
  stat?: OgStat
  /** Primary action of the page hero (`Watch Now`). */
  cta?: string
  /** Origin-relative `/media/...` URL of the art. */
  posterUrl: string | null
  /** Origin-relative `/media/...` URL of a real banner, when the page has one. */
  backdropUrl?: string | null
  shape: OgShape
  /** Adult content: the card falls back to the branded default. */
  unsafe?: boolean
  genres?: string[]
  /** Counts the tab details are made of (`episodes`, `openings`, ...). */
  stats?: Record<string, number>
  /** `/media/...` URLs of avatars the entity already carries. */
  avatarUrls?: string[]
  /** Openings and endings (anime music tab). */
  songs?: OgSong[]
}
