/**
 * Continue list queries for anime.
 *
 * @module domains/user/repositories/continue/anime
 */
import { db } from '@db/client'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { anime } from '@db/schemas/anime'
import { episode } from '@db/schemas/episode'
import { watchProgress } from '@db/schemas/user-media'
import { and, desc, eq, isNotNull, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { wrapDb } from '@shared/errors/db-errors'
import type { ContinueAnimeRow } from '@user/types/continue-repository-types'
import { FINISHED_PERCENT } from './constants'
import { notDismissed } from './dismissal'

export async function findAnime(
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
        nextEpisodeAired: next.aired,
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
          includeAdult ? undefined : safeAnimeFloor(anime.malId, anime.rating),
          or(sql`NOT ${finished}`, isNotNull(next.id)),
          notDismissed(userId, 'anime', latest.animeId, latest.updatedAt)
        )
      )
      .orderBy(desc(latest.updatedAt))
      .limit(limit)
  })
}
