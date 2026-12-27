/**
 * The artist's own biography, shown only with the source it credits.
 *
 * @module domains/music/mappers/artist-detail/biography
 */
import type { ArtistDetailRow } from '@music/types'

/** @returns `null` without a text or a web page to credit */
export const toOwnBiography = ({ ownAbout, aboutUrl }: ArtistDetailRow) => {
  const about = ownAbout?.trim()
  return about && aboutUrl && /^https?:\/\//.test(aboutUrl)
    ? { about, aboutUrl }
    : null
}
