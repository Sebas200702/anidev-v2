/**
 * Data access for the "continue where you left off" list.
 *
 * @module domains/user/repositories/continue/repository
 * @remarks
 * Anime: the latest row per anime (`DISTINCT ON`), dropped when that latest
 * episode is finished (completed, or at {@link FINISHED_PERCENT} % of its
 * duration), so an anime whose newest episode is done leaves the list.
 * Manga: one row per manga, dropped once the last page was reached.
 * Both apply the parental `safe` floor unless `includeAdult` is set (the same
 * predicates the catalog lists use). The floor only hides: progress rows are
 * never deleted, so lifting the filter lists those titles again.
 */
import { db } from '@db/client'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { anime } from '@db/schemas/anime'
import { episode } from '@db/schemas/episode'
import { manga } from '@db/schemas/manga'
import { mangaProgress } from '@db/schemas/manga-progress'
import { watchProgress } from '@db/schemas/user-media'
import { and, desc, eq, isNull, lt, lte, or, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import type { ContinueAnimeRow, ContinueMangaRow } from './types'

/** Percent of an episode that counts it as finished (integer math in SQL). */
const FINISHED_PERCENT = 95

export const continueRepository = {
  async findAnime(
    userId: string,
    limit: number,
    includeAdult = false
  ): Promise<ContinueAnimeRow[]> {
    try {
      const latest = db
        .selectDistinctOn([watchProgress.animeId])
        .from(watchProgress)
        .where(eq(watchProgress.userId, userId))
        .orderBy(watchProgress.animeId, desc(watchProgress.updatedAt))
        .as('latest')
      return await db
        .select({
          animeId: latest.animeId,
          title: anime.title,
          titleEnglish: anime.titleEnglish,
          titleJapanese: anime.titleJapanese,
          episodeId: latest.episodeId,
          episodeNumber: latest.episodeNumber,
          episodeTitle: episode.title,
          progressSeconds: latest.progressSeconds,
          durationSeconds: latest.durationSeconds,
          updatedAt: latest.updatedAt,
        })
        .from(latest)
        .innerJoin(anime, eq(anime.malId, latest.animeId))
        .leftJoin(episode, eq(episode.id, latest.episodeId))
        .where(
          and(
            includeAdult
              ? undefined
              : safeAnimeFloor(anime.malId, anime.rating),
            eq(latest.completed, false),
            or(
              isNull(latest.durationSeconds),
              lte(latest.durationSeconds, 0),
              sql`${latest.progressSeconds} * 100 < ${latest.durationSeconds} * ${sql.raw(String(FINISHED_PERCENT))}`
            )
          )
        )
        .orderBy(desc(latest.updatedAt))
        .limit(limit)
    } catch (error) {
      throw dbError('[CONTINUE_ANIME]', { userId }, error)
    }
  },

  async findManga(
    userId: string,
    limit: number,
    includeAdult = false
  ): Promise<ContinueMangaRow[]> {
    try {
      return await db
        .select({
          mangaId: mangaProgress.mangaId,
          title: manga.title,
          titleEnglish: manga.titleEnglish,
          titleJapanese: manga.titleJapanese,
          source: mangaProgress.source,
          chapterId: mangaProgress.chapterId,
          chapterNumber: mangaProgress.chapterNumber,
          page: mangaProgress.page,
          pageCount: mangaProgress.pageCount,
          updatedAt: mangaProgress.updatedAt,
        })
        .from(mangaProgress)
        .innerJoin(manga, eq(manga.malId, mangaProgress.mangaId))
        .where(
          and(
            eq(mangaProgress.userId, userId),
            includeAdult ? undefined : eq(manga.isAdult, false),
            or(
              lte(mangaProgress.pageCount, 0),
              lt(mangaProgress.page, sql`${mangaProgress.pageCount} - 1`)
            )
          )
        )
        .orderBy(desc(mangaProgress.updatedAt))
        .limit(limit)
    } catch (error) {
      throw dbError('[CONTINUE_MANGA]', { userId }, error)
    }
  },
}
