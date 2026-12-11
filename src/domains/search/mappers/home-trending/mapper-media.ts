/**
 * Maps the media picks (anime, manga, music) to dossier entries.
 *
 * @module domains/search/mappers/home-trending/mapper-media
 */
import {
  buildAnimeAssetUrl,
  pickBestAsset,
} from '@anime/mappers/anime-carousel'
import type { MediaAsset } from '@media/types'
import type {
  TrendingAnimeRow,
  TrendingMangaRow,
  TrendingMusicRow,
} from '@search/repositories/home-trending'
import {
  buildAnimePosterUrl,
  buildMangaCoverUrl,
  buildSongCoverUrl,
} from '@search/mappers/search-preview'
import { flipName, formatCompact } from '@utils/preview-facts'
import {
  HOME_TRENDING_EPISODES_PREFIX,
  HOME_TRENDING_NAMES_SEPARATOR,
} from './constants'
import {
  cleanSynopsis,
  field,
  formatScore,
  humanize,
  scoreField,
  searchHref,
} from './helpers'
import type { TrendingEntry } from './types'

const membersMetric = (members: number | null | undefined) => ({
  label: 'Members',
  value: formatCompact(members) ?? '0',
})

/** English title when it differs from the romaji one. */
const englishAltTitle = (title: string, english: string | null | undefined) =>
  english && english !== title ? english : undefined

/** `undefined` instead of the `''` an absent asset yields. */
const assetUrl = (malId: number, type: string, media: MediaAsset[]) =>
  buildAnimeAssetUrl(malId, type, pickBestAsset(media, type)) || undefined

/**
 * The anime pick.
 *
 * @param media - Artwork assets of the anime (banner, clear logo)
 */
export const mapAnimeEntry = (
  row: TrendingAnimeRow,
  media: MediaAsset[]
): TrendingEntry => ({
  kind: 'anime',
  title: row.title,
  altTitle: englishAltTitle(row.title, row.titleEnglish),
  href: `/anime/${row.malId}`,
  imageUrl: buildAnimePosterUrl(row.malId, 'large'),
  logoUrl: assetUrl(row.malId, 'clearlogo', media),
  backdropUrl: assetUrl(row.malId, 'banner', media),
  workUrls: [],
  synopsis: cleanSynopsis(row.synopsis),
  metric: membersMetric(row.members),
  fields: [
    ...field('Type', row.type),
    ...field('Episodes', row.episodes),
    ...field(
      'Season',
      row.season && row.year ? `${humanize(row.season)} ${row.year}` : null
    ),
    ...field('Studio', row.studio),
    ...field('Source', row.source),
    ...scoreField('Score', formatScore(row.score)),
    ...field('Status', row.status),
  ],
})

/** The manga pick; manga have no detail page, so it links a search. */
export const mapMangaEntry = (row: TrendingMangaRow): TrendingEntry => ({
  kind: 'manga',
  title: row.title,
  altTitle: englishAltTitle(row.title, row.titleEnglish),
  href: searchHref('manga', { q: row.title }),
  imageUrl: buildMangaCoverUrl(row.malId, 'large'),
  workUrls: [],
  synopsis: cleanSynopsis(row.synopsis),
  metric: membersMetric(row.members),
  fields: [
    ...field('Type', humanize(row.type)),
    ...field(
      'Author',
      row.authors.map(flipName).join(HOME_TRENDING_NAMES_SEPARATOR)
    ),
    ...field('Serialized', row.serialization),
    ...field('Since', row.year ? String(row.year) : null),
    ...field('Chapters', row.chapters),
    ...field('Volumes', row.volumes),
    ...scoreField('Score', formatScore(row.score)),
    ...field('Status', humanize(row.status)),
  ],
})

/** The music pick: the anime pick's first opening. */
export const mapMusicEntry = (row: TrendingMusicRow): TrendingEntry => {
  const title = row.title ?? row.anime
  const year = row.releaseYear ?? row.animeYear
  return {
    kind: 'music',
    title,
    altTitle: row.artists.join(', ') || undefined,
    href: searchHref('music', { q: title }),
    imageUrl: buildSongCoverUrl(row.id),
    workUrls: [],
    metric: membersMetric(row.members),
    fields: [
      ...field('Artist', row.artists.join(', ')),
      ...field('Kind', `Opening${row.sequence ? ` ${row.sequence}` : ''}`),
      ...field('Anime', row.anime),
      ...field(
        'Episodes',
        row.episodes?.replace(HOME_TRENDING_EPISODES_PREFIX, '')
      ),
      ...field('Year', year ? String(year) : null),
    ],
  }
}
