/**
 * Popularity query of the system playlists.
 *
 * @module domains/music/repositories/system-playlist-tracks/popular
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { music } from '@db/schemas/music'
import { asc, eq, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import { trackIds } from './order'
import { publicTrackFilter } from './playable'

/**
 * Globally popular tracks.
 *
 * @remarks Seam for T6d: today the signal is the MAL `members` count of the
 * most followed anime a track belongs to. Once plays are tracked, rank by
 * play count here and keep this signature.
 */
export const findPopularTracks = async (limit: number): Promise<number[]> => {
  try {
    const rows = await db
      .select({ id: music.id })
      .from(animeMusic)
      .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
      .innerJoin(music, eq(music.id, animeMusic.musicId))
      .where(publicTrackFilter())
      .groupBy(music.id)
      .orderBy(sql`max(${anime.members}) desc nulls last`, asc(music.id))
      .limit(limit)
    return trackIds(rows)
  } catch (error) {
    throw dbError('[FIND_POPULAR_TRACKS]', { limit }, error)
  }
}
