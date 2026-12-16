/**
 * Entity data a card needs, independent of the tab.
 *
 * @module domains/seo/services/og-image/loaders/types
 */
import type { OgShape } from '../types'

export interface OgSource {
  title: string
  facts: string[]
  /** Origin-relative `/media/...` URL of the art. */
  posterUrl: string | null
  shape: OgShape
  /** Adult content: the card falls back to the branded default. */
  unsafe?: boolean
  genres?: string[]
  /** Formatted score for the badge. */
  score?: string
  /** Counts the tab details are made of (`episodes`, `openings`, ...). */
  stats?: Record<string, number>
  /** `/media/...` URLs of avatars the entity already carries. */
  avatarUrls?: string[]
}
