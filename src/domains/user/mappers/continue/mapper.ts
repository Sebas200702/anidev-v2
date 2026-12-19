/**
 * Maps account progress rows into the cards of the continue list.
 *
 * @module domains/user/mappers/continue/mapper
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { buildChapterHref } from '@manga/utils/manga-chapter-href'
import type {
  ContinueAnimeRow,
  ContinueMangaRow,
} from '@user/repositories/continue'
import type { ContinueItem } from '@user/schemas/continue-schema'

/** Cards the list shows at most. */
export const CONTINUE_LIMIT = 20

type AnimeItem = Extract<ContinueItem, { kind: 'anime' }>
type MangaItem = Extract<ContinueItem, { kind: 'manga' }>

/**
 * Card of the episode the user stopped at. `href` is the plain episode page:
 * the player resumes at the saved second by itself.
 */
export const mapContinueAnime = (row: ContinueAnimeRow): AnimeItem => ({
  kind: 'anime',
  animeId: row.animeId,
  title: row.title,
  titleEnglish: row.titleEnglish ?? null,
  titleJapanese: row.titleJapanese ?? null,
  posterUrl: buildMediaUrl({
    entity: 'anime',
    entity_id: row.animeId,
    type: 'poster',
    size: 'large',
    source: 'myanimelist',
  }),
  episodeId: row.episodeId,
  episodeNumber: row.episodeNumber,
  episodeTitle: row.episodeTitle,
  thumbnailUrl: `/media/episode/${row.episodeId}/thumbnail`,
  progressSeconds: row.progressSeconds,
  durationSeconds: row.durationSeconds,
  href: `/anime/${row.animeId}/episode/${row.episodeNumber}`,
  updatedAt: row.updatedAt.toISOString(),
})

/**
 * Card of the page the user stopped at. `pageImageUrl` is resolved fresh on
 * every load by the page-thumb route (page URLs are signed and expire).
 */
export const mapContinueManga = (row: ContinueMangaRow): MangaItem => ({
  kind: 'manga',
  mangaId: row.mangaId,
  title: row.title,
  titleEnglish: row.titleEnglish ?? null,
  titleJapanese: row.titleJapanese ?? null,
  coverUrl: buildMediaUrl({
    entity: 'manga',
    entity_id: row.mangaId,
    type: 'cover',
    size: 'large',
  }),
  source: row.source,
  chapterId: row.chapterId,
  chapterNumber: row.chapterNumber,
  page: row.page,
  pageCount: row.pageCount,
  pageImageUrl: `/api/manga/${row.mangaId}/page-thumb?${new URLSearchParams({
    source: row.source,
    chapter: row.chapterId,
    page: String(row.page),
  })}`,
  href: buildChapterHref(row.mangaId, row.chapterId),
  updatedAt: row.updatedAt.toISOString(),
})

/** Anime and manga cards together, newest first, capped. */
export const mergeContinue = (
  anime: AnimeItem[],
  manga: MangaItem[]
): ContinueItem[] =>
  [...anime, ...manga]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, CONTINUE_LIMIT)
