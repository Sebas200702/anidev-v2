/**
 * @module domains/music/utils/artist-href/util
 * @remarks Single switch point for the link to an artist. There is no artist
 * page yet, so it points to the music search for the name. When the artist
 * route exists, change only this function (the MAL id is already passed).
 */
import { buildFullSearchHref } from '@shared/utils/search-rows/guards'
import { UNKNOWN_ARTIST_NAME } from '@music/constants'

/** Fields of an artist needed to link to it. */
export interface ArtistHrefTarget {
  name: string
  malId?: number | null
}

/**
 * URL of an artist, or `undefined` when the artist is unknown (no link).
 *
 * @example
 * ```typescript
 * buildArtistHref({ name: 'milet', malId: 49523 })
 * // '/search?q=milet&type=music'
 * ```
 */
export const buildArtistHref = ({
  name,
}: ArtistHrefTarget): string | undefined => {
  const trimmed = name.trim()
  if (!trimmed || trimmed === UNKNOWN_ARTIST_NAME) return undefined
  return buildFullSearchHref(trimmed, 'music')
}
