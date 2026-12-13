/**
 * @module domains/music/mappers/music-page/anime
 * @remarks The anime a song belongs to: links, artwork, and the summary line.
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { buildAnimeTabHref } from '@anime/utils/anime-detail-tab'
import type { MusicAnimeDB } from '@music/repositories/anime-music/types'
import {
  formatEpisodesText,
  getSeasonLabel,
  getThemeBadge,
} from '@music/utils/music-labels'
import { normalizeString } from '@shared/utils/string'
import type { MusicPageAnime, MusicPageAppearance } from './types'

/** Slug of an anime page: the lowercase title joined with dashes. */
export const getAnimeSlug = (title: string): string =>
  normalizeString({ string: title, separator: '-', toLowerCase: true })

/** `/anime/:malId/:slug` of an anime. */
export const getAnimeHref = (malId: number, title: string): string =>
  buildAnimeTabHref({ malId, slug: getAnimeSlug(title), tab: 'overview' })

const getSummary = ({ type, episodeCount }: MusicAnimeDB): string =>
  [
    type,
    episodeCount
      ? `${episodeCount} episodio${episodeCount === 1 ? '' : 's'}`
      : undefined,
  ]
    .filter(Boolean)
    .join(' · ')

/** The hero's anime card. */
export const mapAnime = (row: MusicAnimeDB): MusicPageAnime => ({
  malId: row.malId,
  title: row.title,
  ...(row.titleJapanese ? { japaneseTitle: row.titleJapanese } : {}),
  href: getAnimeHref(row.malId, row.title),
  imageUrl: buildMediaUrl({
    entity: 'anime',
    type: 'poster',
    size: 'small',
    entity_id: row.malId,
    source: 'myanimelist',
  }),
  summary: getSummary(row),
  ...(getSeasonLabel(row.season, row.year)
    ? { seasonLabel: getSeasonLabel(row.season, row.year) }
    : {}),
})

/** One "Aparece en" row: the anime plus the theme's badge and episodes text. */
export const mapAppearance = (
  row: MusicAnimeDB,
  typeCode: string
): MusicPageAppearance => {
  const badge = getThemeBadge(typeCode, row.sequence)
  const episodesText = formatEpisodesText(row.episodes)
  return {
    ...mapAnime(row),
    ...(badge ? { badge } : {}),
    ...(episodesText ? { episodesText } : {}),
  }
}
