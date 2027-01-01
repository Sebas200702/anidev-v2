/**
 * Maps account progress rows into the cards of the continue list.
 *
 * @module domains/user/mappers/continue/mapper
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { chapterCoverUrl } from '@manga/utils/manga-chapter-cover'
import { toNumberedChapterId } from '@manga/utils/manga-chapter-id'
import { buildChapterHref } from '@manga/utils/manga-chapter-href'
import type { ContinueAnimeRow, ContinueMangaRow } from '@user/types'
import type { ContinueItem } from '@user/schemas/continue-schema'
import { withMediaRevision } from '@utils/media-revision'

/** Cards the list shows at most. */
export const CONTINUE_LIMIT = 20

type AnimeItem = Extract<ContinueItem, { kind: 'anime' }>
type MangaItem = Extract<ContinueItem, { kind: 'manga' }>

/**
 * Card of the episode the user stopped at, or of the next one (from its
 * start) once that episode is finished. `href` is the plain episode page: the
 * player resumes at the saved second by itself.
 */
export const mapContinueAnime = (row: ContinueAnimeRow): AnimeItem => {
  const next =
    row.finished && row.nextEpisodeId !== null && row.nextEpisodeNumber !== null
      ? {
          id: row.nextEpisodeId,
          number: row.nextEpisodeNumber,
          title: row.nextEpisodeTitle,
        }
      : null
  return buildAnimeItem(row, next)
}

const buildAnimeItem = (
  row: ContinueAnimeRow,
  next: { id: number; number: number; title: string | null } | null
): AnimeItem => ({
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
  episodeId: next?.id ?? row.episodeId,
  episodeNumber: next?.number ?? row.episodeNumber,
  episodeTitle: next ? next.title : row.episodeTitle,
  thumbnailUrl: withMediaRevision(
    `/media/episode/${next?.id ?? row.episodeId}/thumbnail`
  ),
  progressSeconds: next ? 0 : row.progressSeconds,
  durationSeconds: next ? null : row.durationSeconds,
  href: `/anime/${row.animeId}/episode/${next?.number ?? row.episodeNumber}`,
  updatedAt: row.updatedAt.toISOString(),
})

/** The nearest chapter ahead: a readable one, or by number when it has none. */
const nextOf = (row: ContinueMangaRow) => {
  const { nextChapterId, nextChapterNumber, nextMissingNumber } = row
  const isMissingFirst =
    nextMissingNumber !== null &&
    (nextChapterNumber === null || nextMissingNumber < nextChapterNumber)
  if (isMissingFirst) {
    return {
      id: toNumberedChapterId(nextMissingNumber),
      number: nextMissingNumber,
    }
  }
  return nextChapterId === null
    ? null
    : { id: String(nextChapterId), number: nextChapterNumber }
}

/** Number of the chapter the card of `row` shows. */
export const shownChapterOf = (row: ContinueMangaRow) => ({
  malId: row.mangaId,
  number: (row.finished ? nextOf(row)?.number : null) ?? row.chapterNumber,
})

/**
 * Card of the page the user stopped at, or of the next chapter (page 0) once
 * that chapter is finished. `pageImageUrl` is resolved fresh on every load by
 * the page-thumb route (page URLs are signed and expire).
 *
 * @param volume - Volume of the chapter shown ({@link shownChapterOf}): its
 * cover is the card's art
 */
export const mapContinueManga = (
  row: ContinueMangaRow,
  volume?: number | null
): MangaItem => {
  const next = row.finished ? nextOf(row) : null
  const chapterId = next?.id ?? row.chapterId
  const page = next ? 0 : row.page
  return {
    kind: 'manga',
    mangaId: row.mangaId,
    title: row.title,
    titleEnglish: row.titleEnglish ?? null,
    titleJapanese: row.titleJapanese ?? null,
    coverUrl: chapterCoverUrl(row.mangaId, volume),
    source: row.source,
    chapterId,
    chapterNumber: next ? next.number : row.chapterNumber,
    page,
    pageCount: next ? 0 : row.pageCount,
    pageImageUrl: `/api/manga/${row.mangaId}/page-thumb?${new URLSearchParams({
      source: row.source,
      chapter: chapterId,
      page: String(page),
    })}`,
    href: buildChapterHref(row.mangaId, chapterId),
    updatedAt: row.updatedAt.toISOString(),
  }
}

/** Anime and manga cards together, newest first, capped. */
export const mergeContinue = (
  anime: AnimeItem[],
  manga: MangaItem[]
): ContinueItem[] =>
  [...anime, ...manga]
    .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, CONTINUE_LIMIT)
