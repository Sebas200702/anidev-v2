/**
 * Fills what our own artist data is missing with TMDB's, for the page only.
 *
 * @module domains/music/utils/tmdb-fill/util
 */
import type { ArtistDetail } from '@music/types'
import type { TmdbPerson } from '@people/types'
import { formatPartialDate } from '@people/utils/partial-date'
import { isKnownValue } from '@people/utils/profile-facts'
import { fillLinks } from '@people/utils/tmdb-fill'

const known = (value: string | null | undefined) =>
  isKnownValue(value) ? (value ?? '').trim() : null

const date = (own: string | null, other: string | null) =>
  own ?? (formatPartialDate(other, 'short') || null)

/** The artist to draw and whether anything on it comes from TMDB. */
export const fillArtistDetail = (
  artist: ArtistDetail,
  tmdb: TmdbPerson | null
): { artist: ArtistDetail; isTmdbSourced: boolean } => {
  if (!tmdb) return { artist, isTmdbSourced: false }
  const place = known(tmdb.birthplace)
  const hasPlace = artist.info.some(({ label }) => label === 'Hometown')
  const isGroup = artist.kind === 'group'
  const aliases = artist.facts.alias ? [] : (tmdb.aliases ?? [])
  const filled: ArtistDetail = {
    ...artist,
    // A group is never born, whatever its matched person says.
    birthday: isGroup ? artist.birthday : date(artist.birthday, tmdb.birthday),
    deathDate: isGroup
      ? artist.deathDate
      : date(artist.deathDate, tmdb.deathday),
    info:
      place && !hasPlace
        ? [...artist.info, { label: 'Hometown', value: place }]
        : artist.info,
    about: artist.about ?? known(tmdb.biography),
    facts:
      aliases.length > 0 ? { ...artist.facts, alias: aliases } : artist.facts,
    websites: fillLinks(artist.websites, tmdb),
  }
  const isTmdbSourced = (Object.keys(filled) as (keyof ArtistDetail)[]).some(
    (key) => filled[key] !== artist[key]
  )
  return { artist: isTmdbSourced ? filled : artist, isTmdbSourced }
}
