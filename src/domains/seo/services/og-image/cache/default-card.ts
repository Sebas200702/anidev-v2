/**
 * Branded default card (also the fallback for unsafe entities).
 *
 * @module domains/seo/services/og-image/cache/default-card
 * @remarks Logo-led: the frame holds the AniDev lockup where entity art would
 * be, the catalogs are the chips.
 */
import type { OgCard } from '@seo/services/og-image/types'

export const DEFAULT_OG_CARD: OgCard = {
  section: 'default',
  kicker: 'Anime · Manga · Anime music',
  title: 'Discover anime, manga & anime music',
  subtitle: 'Characters, voice actors, openings & endings',
  facts: [],
  genres: ['Anime', 'Manga', 'Music'],
  poster: null,
  shape: 'brand',
}
