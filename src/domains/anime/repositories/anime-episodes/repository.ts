/**
 * Data access for per-anime episode rows.
 *
 * @module domains/anime/repositories/anime-episodes/repository
 */
import { and, asc, count, eq, sql } from 'drizzle-orm'
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { episode } from '@db/schemas/episode'
import type { EpisodeDB } from '@anime/types'
import { wrapDb } from '@shared/errors/db-errors'
import type {
  DatedEpisode,
  EpisodeReleaseContext,
} from '@anime/utils/episode-release'
import type { EpisodesPageInput } from './types'

/**
 * Repository for the `episode` table scoped to one anime.
 *
 * @remarks
 * Every query filters by `anime_id`, served by `episode_anime_number_unique`
 * (`anime_id`, `number`). Empty results are `[]` / `0` / `undefined`, never
 * errors — the service decides between "no episodes" and "no anime".
 *
 * @see {@link animeEpisodesService}
 */
export const animeEpisodesRepository = {
  /**
   * Loads one page of an anime's episodes ordered by number.
   *
   * @param input - {@link EpisodesPageInput}
   * @returns {@link EpisodeDB} rows for the page (`[]` past the end)
   *
   * @throws {InfraError} On database failure (`[GET_EPISODES_PAGE]`)
   */
  async getEpisodesPage({
    malId,
    page,
    limit,
  }: EpisodesPageInput): Promise<EpisodeDB[]> {
    return wrapDb('[GET_EPISODES_PAGE]', { malId, page, limit }, async () => {
      return await db
        .select()
        .from(episode)
        .where(eq(episode.animeId, malId))
        .orderBy(asc(episode.number))
        .limit(limit)
        .offset((page - 1) * limit)
    })
  },

  /**
   * Counts an anime's episodes.
   *
   * @param malId - Parent anime MAL ID
   * @returns Episode count (`0` when none)
   *
   * @throws {InfraError} On database failure (`[COUNT_EPISODES]`)
   */
  async countEpisodes(malId: number): Promise<number> {
    return wrapDb('[COUNT_EPISODES]', { malId }, async () => {
      const result = await db
        .select({ count: count() })
        .from(episode)
        .where(eq(episode.animeId, malId))
      return result[0]?.count ?? 0
    })
  },

  /**
   * Loads one episode by its number within an anime.
   *
   * @param malId - Parent anime MAL ID
   * @param number - Episode number
   * @returns The {@link EpisodeDB} row, or `undefined` when absent
   *
   * @throws {InfraError} On database failure (`[GET_EPISODE_BY_NUMBER]`)
   */
  async getEpisodeByNumber(
    malId: number,
    number: number
  ): Promise<EpisodeDB | undefined> {
    return wrapDb('[GET_EPISODE_BY_NUMBER]', { malId, number }, async () => {
      const [row] = await db
        .select()
        .from(episode)
        .where(and(eq(episode.animeId, malId), eq(episode.number, number)))
        .limit(1)
      return row
    })
  },

  /**
   * Loads what dates an anime's episodes, in one query.
   *
   * @param malId - Parent anime MAL ID
   * @param today - `YYYY-MM-DD` in Japan
   * @returns The anime facts with its last past-dated episode and every later
   * date, or `undefined` when the anime is missing
   *
   * @throws {InfraError} On database failure (`[GET_EPISODE_RELEASE]`)
   */
  async getReleaseContext(
    malId: number,
    today: string
  ): Promise<EpisodeReleaseContext | undefined> {
    return wrapDb('[GET_EPISODE_RELEASE]', { malId, today }, async () => {
      const lastPast = sql`(select max(${episode.number}) from ${episode}
        where ${episode.animeId} = ${malId} and ${episode.aired} <= ${today})`
      const dated = sql<DatedEpisode[]>`(select coalesce(json_agg(
        json_build_object('number', ${episode.number}, 'aired', ${episode.aired})
        ), '[]') from ${episode} where ${episode.animeId} = ${malId}
        and (${episode.aired} > ${today} or ${episode.number} = ${lastPast}))`
      const [row] = await db
        .select({
          status: anime.status,
          broadcastDay: anime.broadcastDay,
          broadcastTime: anime.broadcastTime,
          airedFrom: anime.airedFrom,
          airedTo: anime.airedTo,
          dated,
        })
        .from(anime)
        .where(eq(anime.malId, malId))
      if (!row) return undefined
      const day = (value: Date | null) =>
        value?.toISOString().slice(0, 10) ?? null
      const { dated: episodes, airedFrom, airedTo, ...facts } = row
      return {
        facts: { ...facts, airedFrom: day(airedFrom), airedTo: day(airedTo) },
        dated: episodes,
      }
    })
  },
}
