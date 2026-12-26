/**
 * What dates the episodes of several anime, read in one query.
 *
 * @module domains/anime/repositories/anime-episodes/release-contexts
 */
import { inArray, sql } from 'drizzle-orm'
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { episode } from '@db/schemas/episode'
import { wrapDb } from '@shared/errors/db-errors'
import type {
  DatedEpisode,
  EpisodeReleaseContext,
} from '@anime/utils/episode-release'

const day = (value: Date | null) => value?.toISOString().slice(0, 10) ?? null

/**
 * @param malIds - Parent anime MAL IDs
 * @param today - `YYYY-MM-DD` in Japan
 * @returns Per anime, its facts with the last past-dated episode and every
 * later date; a missing anime has no entry
 *
 * @throws {InfraError} On database failure (`[GET_EPISODE_RELEASE]`)
 */
export const getReleaseContexts = async (
  malIds: readonly number[],
  today: string
): Promise<Map<number, EpisodeReleaseContext>> => {
  if (malIds.length === 0) return new Map()
  return wrapDb('[GET_EPISODE_RELEASE]', { malIds, today }, async () => {
    // Spelled out: Drizzle drops the table of a column it takes for the outer.
    const outer = sql.raw('"anime"."mal_id"')
    const lastPast = sql`(select max(${episode.number}) from ${episode}
      where ${episode.animeId} = ${outer} and ${episode.aired} <= ${today})`
    const dated = sql<DatedEpisode[]>`(select coalesce(json_agg(
      json_build_object('number', ${episode.number}, 'aired', ${episode.aired})
      ), '[]') from ${episode} where ${episode.animeId} = ${outer}
      and (${episode.aired} > ${today} or ${episode.number} = ${lastPast}))`
    const rows = await db
      .select({
        malId: anime.malId,
        status: anime.status,
        broadcastDay: anime.broadcastDay,
        broadcastTime: anime.broadcastTime,
        airedFrom: anime.airedFrom,
        airedTo: anime.airedTo,
        episodes: anime.episodes,
        dated,
      })
      .from(anime)
      .where(inArray(anime.malId, [...malIds]))
    return new Map(
      rows.map(({ malId, dated: episodes, airedFrom, airedTo, ...facts }) => [
        malId,
        {
          facts: { ...facts, airedFrom: day(airedFrom), airedTo: day(airedTo) },
          dated: episodes,
        },
      ])
    )
  })
}
