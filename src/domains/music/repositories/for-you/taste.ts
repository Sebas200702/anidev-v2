/**
 * Taste profile and anime lookups behind "For you".
 *
 * @module domains/music/repositories/for-you/taste
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { animeGenre } from '@db/schemas/anime-taxonomy-relations'
import { music } from '@db/schemas/music'
import { musicArtist } from '@db/schemas/music-relations'
import { and, asc, count, desc, eq, inArray } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import { byAnimeScore, trackIds } from '../system-playlist-tracks/order'
import { publicTrackFilter } from '../system-playlist-tracks/playable'
import type { TasteProfile } from './types'

/** Top artists, anime and genres across `seedIds`; ties break by lower id. */
export const findTasteProfile = async (
  seedIds: number[],
  limit: number
): Promise<TasteProfile> => {
  if (seedIds.length === 0) return { artistIds: [], animeIds: [], genreIds: [] }
  try {
    const [artists, animes, genres] = await Promise.all([
      db
        .select({ id: musicArtist.artistId })
        .from(musicArtist)
        .where(inArray(musicArtist.musicId, seedIds))
        .groupBy(musicArtist.artistId)
        .orderBy(desc(count()), asc(musicArtist.artistId))
        .limit(limit),
      db
        .select({ id: animeMusic.animeId })
        .from(animeMusic)
        .where(inArray(animeMusic.musicId, seedIds))
        .groupBy(animeMusic.animeId)
        .orderBy(desc(count()), asc(animeMusic.animeId))
        .limit(limit),
      db
        .select({ id: animeGenre.genreId })
        .from(animeMusic)
        .innerJoin(animeGenre, eq(animeGenre.animeId, animeMusic.animeId))
        .where(inArray(animeMusic.musicId, seedIds))
        .groupBy(animeGenre.genreId)
        .orderBy(desc(count()), asc(animeGenre.genreId))
        .limit(limit),
    ])
    return {
      artistIds: artists.map((row) => row.id),
      animeIds: animes.map((row) => row.id),
      genreIds: genres.map((row) => row.id),
    }
  } catch (error) {
    throw dbError('[FIND_TASTE_PROFILE]', { seeds: seedIds.length }, error)
  }
}

/** Playable tracks of one anime, best-scored anime first (then id). */
export const findTracksByAnime = async (
  animeId: number,
  limit: number
): Promise<number[]> => {
  try {
    const rows = await db
      .select({ id: music.id })
      .from(animeMusic)
      .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
      .innerJoin(music, eq(music.id, animeMusic.musicId))
      .where(and(eq(animeMusic.animeId, animeId), publicTrackFilter()))
      .groupBy(music.id)
      .orderBy(...byAnimeScore())
      .limit(limit)
    return trackIds(rows)
  } catch (error) {
    throw dbError('[FIND_TRACKS_BY_ANIME]', { animeId }, error)
  }
}
