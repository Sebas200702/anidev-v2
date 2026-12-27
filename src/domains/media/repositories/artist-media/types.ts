/**
 * Parameters of the artist media queries.
 *
 * @module domains/media/repositories/artist-media/types
 */

/** One artist and one media type. */
export interface GetArtistMediaByTypeParams {
  /** `artist.id`. */
  artistId: number
  mediaType: string
}
