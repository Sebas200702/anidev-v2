/**
 * Branded default card (also the fallback for unsafe entities).
 *
 * @module domains/seo/services/og-image/cache/default-card
 * @remarks The hero of an entity page with the AniDev mark on its plate,
 * the catalogs as genre tiles and the header's catalog nav as tabs.
 */
import type { OgCard } from '../types'

export const DEFAULT_OG_CARD: OgCard = {
  section: 'default',
  kicker: 'Anime · Manga · Anime music',
  title: 'Discover anime, manga & anime music',
  subtitle: 'Characters, voice actors, openings & endings',
  facts: [],
  genres: ['Anime', 'Manga', 'Music'],
  nav: [
    { id: 'anime', label: 'Anime' },
    { id: 'manga', label: 'Manga' },
    { id: 'music', label: 'Music' },
    { id: 'characters', label: 'Characters' },
  ],
  tab: 'anime',
  poster: null,
  shape: 'brand',
}
