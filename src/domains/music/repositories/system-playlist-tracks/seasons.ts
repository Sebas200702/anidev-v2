/**
 * Season queries of the system playlists.
 *
 * @module domains/music/repositories/system-playlist-tracks/seasons
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { music } from '@db/schemas/music'
import { and, countDistinct, desc, eq, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import { byAnimeScore, seasonRank, trackIds } from './order'
import { publicTrackFilter } from './playable'
import type { SeasonTrackGroup } from './types'

/** Newest seasons first, only those with playable tracks. */
export const findRecentSeasons = async (
  limit: number
): Promise<SeasonTrackGroup[]> => {
  try {
    const rows = await db
      .select({
        year: anime.year,
        season: anime.season,
        trackCount: countDistinct(music.id),
      })
      .from(animeMusic)
      .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
      .innerJoin(music, eq(music.id, animeMusic.musicId))
      .where(
        and(
          sql`${anime.year} is not null and ${seasonRank} is not null`,
          publicTrackFilter()
        )
      )
      .groupBy(anime.year, anime.season)
      .orderBy(desc(anime.year), desc(seasonRank))
      .limit(limit)
    return rows as SeasonTrackGroup[]
  } catch (error) {
    throw dbError('[FIND_RECENT_SEASONS]', { limit }, error)
  }
}

/** Season tracks, best-scored anime first. */
export const findTracksBySeason = async (
  year: number,
  season: string,
  limit: number
): Promise<number[]> => {
  try {
    const rows = await db
      .select({ id: music.id })
      .from(animeMusic)
      .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
      .innerJoin(music, eq(music.id, animeMusic.musicId))
      .where(
        and(eq(anime.year, year), eq(anime.season, season), publicTrackFilter())
      )
      .groupBy(music.id)
      .orderBy(...byAnimeScore())
      .limit(limit)
    return trackIds(rows)
  } catch (error) {
    throw dbError('[FIND_TRACKS_BY_SEASON]', { year, season }, error)
  }
}
