/**
 * Genre queries of the system playlists.
 *
 * @module domains/music/repositories/system-playlist-tracks/genres
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { genre } from '@db/schemas/anime-taxonomy'
import { animeGenre } from '@db/schemas/anime-taxonomy-relations'
import { music } from '@db/schemas/music'
import { and, asc, countDistinct, desc, eq } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import { byAnimeScore, trackIds } from './order'
import { publicTrackFilter } from './playable'
import type { TrackGroup } from './types'

/** Genres with the most playable tracks, ties broken by name. */
export const findTopGenres = async (limit: number): Promise<TrackGroup[]> => {
  try {
    return await db
      .select({
        id: genre.malId,
        name: genre.name,
        trackCount: countDistinct(music.id),
      })
      .from(animeGenre)
      .innerJoin(genre, eq(genre.malId, animeGenre.genreId))
      .innerJoin(animeMusic, eq(animeMusic.animeId, animeGenre.animeId))
      .innerJoin(music, eq(music.id, animeMusic.musicId))
      .where(publicTrackFilter())
      .groupBy(genre.malId, genre.name)
      .orderBy(desc(countDistinct(music.id)), asc(genre.name))
      .limit(limit)
  } catch (error) {
    throw dbError('[FIND_TOP_GENRES]', { limit }, error)
  }
}

/** Genre tracks, best-scored anime first. */
export const findTracksByGenre = async (
  genreId: number,
  limit: number
): Promise<number[]> => {
  try {
    const rows = await db
      .select({ id: music.id })
      .from(animeGenre)
      .innerJoin(animeMusic, eq(animeMusic.animeId, animeGenre.animeId))
      .innerJoin(anime, eq(anime.malId, animeGenre.animeId))
      .innerJoin(music, eq(music.id, animeMusic.musicId))
      .where(and(eq(animeGenre.genreId, genreId), publicTrackFilter()))
      .groupBy(music.id)
      .orderBy(...byAnimeScore())
      .limit(limit)
    return trackIds(rows)
  } catch (error) {
    throw dbError('[FIND_TRACKS_BY_GENRE]', { genreId }, error)
  }
}
