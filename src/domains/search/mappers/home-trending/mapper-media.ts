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
import { buildCatalogHref } from '@utils/entity-route'
import { flipName, formatCompact } from '@search/utils/preview-facts'
import {
  HOME_TRENDING_EPISODES_PREFIX,
  HOME_TRENDING_NAMES_SEPARATOR,
} from './constants'
import {
  cleanSynopsis,
  createField,
  formatScore,
  humanize,
  createScoreField,
} from './helpers'
import type { TrendingEntry } from './types'

const buildMembersMetric = (members: number | null | undefined) => ({
  label: 'Members',
  value: formatCompact(members) ?? '0',
})

/** English title when it differs from the romaji one. */
const getEnglishAltTitle = (
  title: string,
  english: string | null | undefined
) => (english && english !== title ? english : undefined)

/** `undefined` instead of the `''` an absent asset yields. */
const buildAssetUrl = (malId: number, type: string, media: MediaAsset[]) =>
  buildAnimeAssetUrl(malId, type, pickBestAsset(media, type)) || undefined

/**
 * The anime pick.
 *
 * @param media - Artwork assets of the anime (banner, clear logo)
 */
export const mapAnimeEntry = (
  row: TrendingAnimeRow,
  media: MediaAsset[]
): TrendingEntry => {
  const { malId, title, titleEnglish, titleJapanese } = row
  return {
    kind: 'anime',
    title,
    titleEnglish: titleEnglish || null,
    titleJapanese: titleJapanese || null,
    altTitle: getEnglishAltTitle(title, titleEnglish),
    href: buildCatalogHref('anime', malId, title),
    imageUrl: buildAnimePosterUrl(malId, 'large'),
    logoUrl: buildAssetUrl(malId, 'clearlogo', media),
    backdropUrl: buildAssetUrl(malId, 'banner', media),
    workUrls: [],
    synopsis: cleanSynopsis(row.synopsis),
    metric: buildMembersMetric(row.members),
    fields: [
      ...createField('Type', row.type),
      ...createField('Episodes', row.episodes),
      ...createField(
        'Season',
        row.season && row.year ? `${humanize(row.season)} ${row.year}` : null
      ),
      ...createField('Studio', row.studio),
      ...createField('Source', row.source),
      ...createScoreField('Score', formatScore(row.score)),
      ...createField('Status', row.status),
    ],
  }
}

/** The manga pick; links its detail page. */
export const mapMangaEntry = (row: TrendingMangaRow): TrendingEntry => {
  const { malId, title, titleEnglish, titleJapanese } = row
  return {
    kind: 'manga',
    title,
    titleEnglish: titleEnglish || null,
    titleJapanese: titleJapanese || null,
    altTitle: getEnglishAltTitle(title, titleEnglish),
    href: buildCatalogHref('manga', malId, title),
    imageUrl: buildMangaCoverUrl(malId, 'large'),
    workUrls: [],
    synopsis: cleanSynopsis(row.synopsis),
    metric: buildMembersMetric(row.members),
    fields: [
      ...createField('Type', humanize(row.type)),
      ...createField(
        'Author',
        row.authors.map(flipName).join(HOME_TRENDING_NAMES_SEPARATOR)
      ),
      ...createField('Serialized', row.serialization),
      ...createField('Since', row.year ? String(row.year) : null),
      ...createField('Chapters', row.chapters),
      ...createField('Volumes', row.volumes),
      ...createScoreField('Score', formatScore(row.score)),
      ...createField('Status', humanize(row.status)),
    ],
  }
}

/** The music pick: the anime pick's first opening. */
export const mapMusicEntry = (row: TrendingMusicRow): TrendingEntry => {
  const title = row.title ?? row.anime
  const sequenceSuffix = row.sequence ? ` ${row.sequence}` : ''
  const openingKind = `Opening${sequenceSuffix}`
  const year = row.releaseYear ?? row.animeYear
  return {
    kind: 'music',
    title,
    altTitle: row.artists.join(', ') || undefined,
    href: buildCatalogHref('music', row.id, title),
    imageUrl: buildSongCoverUrl(row.id),
    workUrls: [],
    metric: buildMembersMetric(row.members),
    fields: [
      ...createField('Artist', row.artists.join(', ')),
      ...createField('Kind', openingKind),
      ...createField('Anime', row.anime),
      ...createField(
        'Episodes',
        row.episodes?.replace(HOME_TRENDING_EPISODES_PREFIX, '')
      ),
      ...createField('Year', year ? String(year) : null),
    ],
  }
}
