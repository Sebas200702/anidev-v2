/**
 * @module domains/music/utils/artist-href/util
 * @remarks Single switch point for the link to an artist: the approved route
 * is `/music/artists/:id/:slug`, keyed by the artist's MAL id. An artist
 * without a MAL id (or an unknown one) has no page, so there is no link.
 */
import { UNKNOWN_ARTIST_NAME } from '@music/constants'
import { slugify } from '@shared/utils/string/slugify-util'

/** Slug used when the name has no letters or digits. */
const FALLBACK_SLUG = 'artist'

/** Fields of an artist needed to link to it. */
export interface ArtistHrefTarget {
  name: string
  malId?: number | null
}

/**
 * URL of an artist page, or `undefined` when the artist cannot be linked.
 *
 * @example
 * ```typescript
 * buildArtistHref({ name: 'milet', malId: 49523 })
 * // '/music/artists/49523/milet'
 * ```
 */
export const buildArtistHref = ({
  name,
  malId,
}: ArtistHrefTarget): string | undefined => {
  const trimmed = name.trim()
  if (!malId || malId <= 0) return undefined
  if (!trimmed || trimmed === UNKNOWN_ARTIST_NAME) return undefined
  const slug = encodeURIComponent(slugify(trimmed) || FALLBACK_SLUG)
  return `/music/artists/${malId}/${slug}`
}
