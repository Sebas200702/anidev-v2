/**
 * Maps the artist rows into the artist page payload.
 *
 * @module domains/music/mappers/artist-detail/mapper
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type {
  ArtistDetail,
  ArtistDetailRow,
  ArtistThemeStatsRow,
  ArtistYearRow,
} from '@music/types'
import {
  buildYearBars,
  extractArtistBio,
  formatBirthday,
  parseArtistAbout,
} from './helpers'

/** Rows the page payload is built from. */
export interface MapArtistDetailInput {
  artist: ArtistDetailRow
  stats: ArtistThemeStatsRow
  years: ArtistYearRow[]
  /** Visible anime that use a song of the artist. */
  animeTotal: number
  /** `/media` URL of the artwork of their most popular anime, if any. */
  backdropUrl?: string
}

/**
 * Maps one artist with its counts to {@link ArtistDetail}.
 *
 * @remarks
 * The portrait is the linked MAL staff poster (like the artist cards);
 * without a staff row there is none, and neither are the birth date,
 * facts or links, which all come from that row's text.
 */
export const mapArtistDetail = ({
  artist,
  stats,
  years,
  animeTotal,
  backdropUrl,
}: MapArtistDetailInput): ArtistDetail => {
  const { id, name, malId, birthday, about } = artist
  const { info, links } = parseArtistAbout(about)
  return {
    id,
    name,
    malId,
    imageUrl:
      malId === null
        ? null
        : buildMediaUrl({
            entity: 'staff',
            type: 'poster',
            size: 'large',
            entity_id: malId,
          }),
    backdropUrl: backdropUrl ?? null,
    birthday: formatBirthday(birthday) ?? null,
    bio: extractArtistBio(about),
    info,
    links,
    ...stats,
    anime: animeTotal,
    ...buildYearBars(years),
  }
}
