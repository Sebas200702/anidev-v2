/**
 * Maps the people picks (character, artist, staff) to dossier entries.
 *
 * @module domains/search/mappers/home-trending/mapper-people
 */
import {
  DEFAULT_ARTIST_TAB,
  buildArtistSlug,
  buildArtistTabHref,
} from '@music/utils/artist-page-tab'
import { toArtistImageUrl } from '@media/mappers/artist-gallery'
import { toStaffPortraitId } from '@music/utils/same-person'
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'
import type {
  TrendingArtistRow,
  TrendingCharacterRow,
  TrendingStaffRow,
} from '@search/types'
import {
  buildAnimePosterUrl,
  buildPortraitUrl,
} from '@search/mappers/search-preview'
import { flipName, formatCompact } from '@search/utils/preview-facts'
import {
  HOME_TRENDING_STAFF_METRIC_LABEL,
  HOME_TRENDING_TITLES_SEPARATOR,
} from './constants'
import { createField, getFirstParagraph } from './helpers'
import type { TrendingEntry } from './types'

const buildPosterUrls = (ids: number[]) =>
  ids.map((malId) => buildAnimePosterUrl(malId, 'small'))

const joinTitles = (titles: string[]) =>
  titles.join(HOME_TRENDING_TITLES_SEPARATOR) || undefined

const findVoiceName = (row: TrendingCharacterRow, language: string) => {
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
    href: buildCharacterHref({ malId: row.malId, name: row.name }),
    imageUrl: buildPortraitUrl('character', row.malId, 'large'),
    workUrls: [],
    synopsis: getFirstParagraph(row.about),
    metric: { label: 'Favorites', value: formatCompact(row.favorites) ?? '0' },
    fields: [
      ...createField('Series', lead?.title),
      ...createField('Role', lead?.role),
      ...createField('Voice (JP)', findVoiceName(row, 'Japanese')),
      ...createField('Voice (EN)', findVoiceName(row, 'English')),
      ...createField(
        'Appears in',
        row.appearances ? `${row.appearances} anime` : null
      ),
    ],
  }
}

/** The artist pick: most theme songs across the most popular anime. */
export const mapArtistEntry = (row: TrendingArtistRow): TrendingEntry => {
  const [top] = row.topSongs
  const staffId = toStaffPortraitId(row.name, row.staffId, row.staff)
  return {
    kind: 'artist',
    title: row.name,
    altTitle: joinTitles(row.topSongs.map((song) => song.anime)),
    href: buildArtistTabHref({
      id: row.id,
      slug: buildArtistSlug(row.name),
      tab: DEFAULT_ARTIST_TAB,
    }),
    imageUrl:
      toArtistImageUrl(row.id, row.media) ??
      (row.hasPortrait && staffId
        ? buildPortraitUrl('staff', staffId, 'large')
        : undefined),
    workUrls: buildPosterUrls(row.topSongs.map((song) => song.animeId)),
    metric: { label: 'Theme songs', value: String(row.songs) },
    fields: [
      ...createField('Top song', top?.title),
      ...createField('From', top?.anime),
      ...createField('Songs', row.songs),
      ...createField('Anime', row.animes),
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
    href: buildPersonHref({ malId: row.malId, name: row.name }),
    imageUrl: buildPortraitUrl('staff', row.malId, 'large'),
    workUrls: buildPosterUrls(row.works.map((work) => work.malId)),
    metric: {
      label: HOME_TRENDING_STAFF_METRIC_LABEL,
      value: String(row.credits),
    },
    fields: [
      ...createField('Roles', row.roles),
      ...createField('Credits', row.credits),
      ...createField('Best known', row.works[0]?.title),
    ],
  }
}
