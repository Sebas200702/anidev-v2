/**
 * Maps the artist rows into the artist page payload.
 *
 * @module domains/music/mappers/artist-detail/mapper
 */
import { toArtistImageUrl } from '@media/mappers/artist-gallery'
import { buildMediaUrl } from '@media/mappers/media-url'
import type {
  ArtistDetail,
  ArtistDetailRow,
  ArtistThemeStatsRow,
  ArtistYearRow,
} from '@music/types'
import { buildYearBars, extractArtistBio, parseArtistAbout } from './helpers'
import { toStaffPortraitId } from '@music/utils/same-person'
import { parseAbout } from '@people/utils/about-facts'
import { type StoredLink, toExternalLinks } from '@people/utils/external-links'
import { formatPartialDate } from '@people/utils/partial-date'
import { formatCountry } from '@people/utils/profile-facts'

/** Rows the page payload is built from. */
export interface MapArtistDetailInput {
  artist: ArtistDetailRow
  stats: ArtistThemeStatsRow
  years: ArtistYearRow[]
  /** Visible anime that use a song of the artist. */
  animeTotal: number
  /** `/media` URL of the artwork of their most popular anime, if any. */
  backdropUrl?: string
  links?: StoredLink[]
}

/** The staff row behind the artist, only when the names agree. */
const matchStaff = ({ name, malId, ...row }: ArtistDetailRow) => {
  if (malId === null || row.staffName === null) return null
  const names = {
    name: row.staffName,
    givenName: row.staffGivenName,
    familyName: row.staffFamilyName,
    aliases: row.staffAliases ?? [],
  }
  if (toStaffPortraitId(name, malId, names) === null) return null
  const { staffName, staffBirthday, about } = row
  return { malId, name: staffName, birthday: staffBirthday, about }
}

/** The portrait of the linked staff row, for an artist without its own. */
const staffImageUrl = (staffMalId: number | undefined): string | null =>
  staffMalId === undefined
    ? null
    : buildMediaUrl({
        entity: 'staff',
        type: 'poster',
        size: 'large',
        entity_id: staffMalId,
      })

const FORMED_LENGTH: Record<string, number> = { day: 10, month: 7 }

/** Only the known part of the formation date; the year without a precision. */
const formatFormed = (date: string | null, precision: string | null) =>
  formatPartialDate(
    date?.slice(0, FORMED_LENGTH[precision ?? ''] ?? 4),
    'short'
  ) || null

/**
 * Maps one artist with its counts to {@link ArtistDetail}.
 *
 * @remarks
 * The portrait is the artist's own, else the linked MAL staff poster (like
 * the artist cards). Without a staff row there are neither birth date, facts
 * nor links, which all come from that row's text.
 */
export const mapArtistDetail = ({
  artist,
  stats,
  years,
  animeTotal,
  backdropUrl,
  links: stored = [],
}: MapArtistDetailInput): ArtistDetail => {
  const { id, name, kind, country, formedDate, formedPrecision } = artist
  const person = matchStaff(artist)
  const about = person?.about ?? null
  const { info, links } = parseArtistAbout(about)
  const birthday = artist.birthday ?? person?.birthday
  return {
    id,
    name,
    malId: person?.malId ?? null,
    imageUrl:
      toArtistImageUrl(id, artist.media) ?? staffImageUrl(person?.malId),
    backdropUrl: backdropUrl ?? null,
    birthday: formatPartialDate(birthday, 'short') || null,
    bio: extractArtistBio(about),
    about: parseAbout(about).prose || null,
    person: person && { malId: person.malId, name: person.name },
    kind,
    country: formatCountry(country) || null,
    formed: formatFormed(formedDate, formedPrecision),
    websites: toExternalLinks(stored),
    info,
    links,
    ...stats,
    anime: animeTotal,
    ...buildYearBars(years),
  }
}
