/**
 * Data access for the "continue where you left off" list.
 *
 * @module domains/user/repositories/continue/repository
 * @remarks
 * Anime: the latest row per anime (`DISTINCT ON`). When that latest episode
 * is finished (completed, or at {@link FINISHED_PERCENT} % of its duration,
 * 100 % included) the next episode is offered in its place; an anime whose
 * finished episode has no next one leaves the list.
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
import { and, desc, eq, isNotNull, lt, lte, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { wrapDb } from '@shared/errors/db-errors'
import type { ContinueAnimeRow, ContinueMangaRow } from './types'

/** Percent of an episode that counts it as finished (integer math in SQL). */
const FINISHED_PERCENT = 95

export const continueRepository = {
  async findAnime(
    userId: string,
    limit: number,
    includeAdult = false
  ): Promise<ContinueAnimeRow[]> {
    return wrapDb('[CONTINUE_ANIME]', { userId }, async () => {
      const latest = db
        .selectDistinctOn([watchProgress.animeId])
        .from(watchProgress)
        .where(eq(watchProgress.userId, userId))
        .orderBy(watchProgress.animeId, desc(watchProgress.updatedAt))
        .as('latest')
      const next = alias(episode, 'next_episode')
      const finished = sql<boolean>`(${latest.completed} OR (coalesce(${latest.durationSeconds}, 0) > 0 AND ${latest.progressSeconds} * 100 >= ${latest.durationSeconds} * ${sql.raw(String(FINISHED_PERCENT))}))`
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
          finished,
          nextEpisodeId: next.id,
          nextEpisodeNumber: next.number,
          nextEpisodeTitle: next.title,
          updatedAt: latest.updatedAt,
        })
        .from(latest)
        .innerJoin(anime, eq(anime.malId, latest.animeId))
        .leftJoin(episode, eq(episode.id, latest.episodeId))
        .leftJoin(
          next,
          and(
            eq(next.animeId, latest.animeId),
            eq(next.number, sql`${latest.episodeNumber} + 1`)
          )
        )
        .where(
          and(
            includeAdult
              ? undefined
              : safeAnimeFloor(anime.malId, anime.rating),
            or(sql`NOT ${finished}`, isNotNull(next.id))
          )
        )
        .orderBy(desc(latest.updatedAt))
        .limit(limit)
    })
  },

  async findManga(
    userId: string,
    limit: number,
    includeAdult = false
  ): Promise<ContinueMangaRow[]> {
    return wrapDb('[CONTINUE_MANGA]', { userId }, async () => {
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
    })
  },
}
