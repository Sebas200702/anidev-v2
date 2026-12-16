/**
 * Branded default card (also the fallback for unsafe entities).
 *
 * @module domains/seo/services/og-image/cache/default-card
 */
import type { OgCard } from '../types'

export const DEFAULT_OG_CARD: OgCard = {
  section: 'default',
  kicker: 'ANIDEV · THE ANIME CATALOG',
  title: 'Discover Anime, Manga & Anime Music',
  facts: ['Characters', 'Voice actors', 'Openings & endings'],
  genres: ['Anime', 'Manga', 'Music'],
  poster: null,
  shape: 'brand',
}
