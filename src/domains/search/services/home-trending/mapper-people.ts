/**
 * Maps the people picks (character, artist, staff) to dossier entries.
 *
 * @module domains/search/services/home-trending/mapper-people
 */
import type {
  TrendingArtistRow,
  TrendingCharacterRow,
  TrendingStaffRow,
} from '@search/repositories/home-trending'
import {
  buildAnimePosterUrl,
  buildPortraitUrl,
} from '@search/mappers/search-preview/helpers'
import { flipName, formatCompact } from '@utils/preview-facts'
import {
  HOME_TRENDING_STAFF_METRIC_LABEL,
  HOME_TRENDING_TITLES_SEPARATOR,
} from './constants'
import { field, firstParagraph, searchHref } from './helpers'
import type { TrendingEntry } from './types'

const posters = (ids: number[]) =>
  ids.map((malId) => buildAnimePosterUrl(malId, 'small'))

const joinTitles = (titles: string[]) =>
  titles.join(HOME_TRENDING_TITLES_SEPARATOR) || undefined

const voiceIn = (row: TrendingCharacterRow, language: string) => {
  const voice = row.voices.find((entry) => entry.language === language)
  return voice ? flipName(voice.name) : null
}

/** The character pick: most favorited, with its voices and series. */
export const mapCharacterEntry = (row: TrendingCharacterRow): TrendingEntry => {
  const title = flipName(row.name)
  const [lead] = row.series
  return {
    kind: 'character',
    title,
    altTitle: lead?.title,
    nativeName: row.nameKanji ?? undefined,
    href: searchHref('characters', { q: title }),
    imageUrl: buildPortraitUrl('character', row.malId, 'large'),
    workUrls: [],
    synopsis: firstParagraph(row.about),
    metric: { label: 'Favorites', value: formatCompact(row.favorites) ?? '0' },
    fields: [
      ...field('Series', lead?.title),
      ...field('Role', lead?.role),
      ...field('Voice (JP)', voiceIn(row, 'Japanese')),
      ...field('Voice (EN)', voiceIn(row, 'English')),
      ...field(
        'Appears in',
        row.appearances ? `${row.appearances} anime` : null
      ),
    ],
  }
}

/** The artist pick: most theme songs across the most popular anime. */
export const mapArtistEntry = (row: TrendingArtistRow): TrendingEntry => {
  const [top] = row.topSongs
  return {
    kind: 'artist',
    title: row.name,
    altTitle: joinTitles(row.topSongs.map((song) => song.anime)),
    href: searchHref('artists', { q: row.name }),
    imageUrl:
      row.hasPortrait && row.staffId
        ? buildPortraitUrl('staff', row.staffId, 'large')
        : undefined,
    workUrls: posters(row.topSongs.map((song) => song.animeId)),
    metric: { label: 'Theme songs', value: String(row.songs) },
    fields: [
      ...field('Top song', top?.title),
      ...field('From', top?.anime),
      ...field('Songs', row.songs),
      ...field('Anime', row.animes),
    ],
  }
}

/** The staff pick: most key credits on the most popular anime. */
export const mapStaffEntry = (row: TrendingStaffRow): TrendingEntry => {
  const title = flipName(row.name)
  return {
    kind: 'staff',
    title,
    altTitle: joinTitles(row.works.map((work) => work.title)),
    href: searchHref('staff', { q: title }),
    imageUrl: buildPortraitUrl('staff', row.malId, 'large'),
    workUrls: posters(row.works.map((work) => work.malId)),
    metric: {
      label: HOME_TRENDING_STAFF_METRIC_LABEL,
      value: String(row.credits),
    },
    fields: [
      ...field('Roles', row.roles),
      ...field('Credits', row.credits),
      ...field('Best known', row.works[0]?.title),
    ],
  }
}
