/**
 * Domain types for music artist search cards.
 *
 * @module domains/music/types/artist-card
 */
import type { MediaAsset } from '@media/types/media-types'
import type { PersonNames } from '@music/utils/same-person'
import type { z } from 'zod'
import type { artistCardSchema } from '@music/schemas/artist-card-schema'
import type { ARTIST_SEARCH_SORTS } from '@music/constants'

/**
 * Artist summary used in search results.
 *
 * @remarks Inferred from {@link artistCardSchema}. Produced by {@link mapArtistCard}.
 */
export type ArtistCard = z.infer<typeof artistCardSchema>

/**
 * Artist search parameters (validated upstream).
 *
 * @remarks
 * | Field | Meaning |
 * |-------|---------|
 * | `query` | name contains; absent/blank = browse every artist |
 * | `type` | has at least one visible theme of that type |
 * | `minSongs` | has at least N visible themes |
 * | `provider` | has a visible theme on any given store |
 * | `sort` | `relevance` (default with query), `songs` (default without), `name` |
 */
export type ArtistSearchQuery = {
  query?: string
  page: number
  limit: number
  type?: 'OP' | 'ED'
  minSongs?: number
  /** Store slugs; normalized to known {@link MUSIC_STREAM_PROVIDERS}. */
  provider?: string[]
  sort?: (typeof ARTIST_SEARCH_SORTS)[number]
}

/** {@link ArtistSearchQuery} without pagination (list + count filters). */
export type ArtistSearchFilters = Omit<ArtistSearchQuery, 'page' | 'limit'>

/** Artist row with its song and anime counts, before mapping. */
export type ArtistCardRow = Omit<ArtistCard, 'imageUrl'> & {
  /** Its own posters, preferred first. */
  media?: MediaAsset[]
  /** Names of the staff row `malId` points to. */
  staff: PersonNames | null
}
