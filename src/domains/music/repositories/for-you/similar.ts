/**
 * Catalog lookups that widen a taste seed: similar anime, names, playability.
 *
 * @module domains/music/repositories/for-you/similar
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { genre } from '@db/schemas/anime-taxonomy'
import { animeGenre } from '@db/schemas/anime-taxonomy-relations'
import { artist } from '@db/schemas/artist'
import { music } from '@db/schemas/music'
import { and, eq, inArray, ne } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import { byAnimeScore, trackIds } from '../system-playlist-tracks/order'
import { publicTrackFilter } from '../system-playlist-tracks/playable'
import type { SeedIds, SeedNames } from './types'

/**
 * Playable tracks of other anime sharing a genre with `animeId`, best-scored
 * anime first (then id). The anime's own tracks are not excluded here.
 */
export const findTracksBySimilarAnime = async (
  animeId: number,
  limit: number
): Promise<number[]> => {
  try {
    const sharedGenres = db
      .select({ id: animeGenre.genreId })
      .from(animeGenre)
      .where(eq(animeGenre.animeId, animeId))
    const rows = await db
      .select({ id: music.id })
      .from(animeGenre)
      .innerJoin(animeMusic, eq(animeMusic.animeId, animeGenre.animeId))
      .innerJoin(anime, eq(anime.malId, animeGenre.animeId))
      .innerJoin(music, eq(music.id, animeMusic.musicId))
      .where(
        and(
          inArray(animeGenre.genreId, sharedGenres),
          ne(animeGenre.animeId, animeId),
          publicTrackFilter()
        )
      )
      .groupBy(music.id)
      .orderBy(...byAnimeScore())
      .limit(limit)
    return trackIds(rows)
  } catch (error) {
    throw dbError('[FIND_TRACKS_BY_SIMILAR_ANIME]', { animeId }, error)
  }
}

/** Keeps the ids that are playable and not exclusively adult, in input order. */
export const filterPublicTracks = async (ids: number[]): Promise<number[]> => {
  if (ids.length === 0) return []
  try {
    const rows = await db
      .select({ id: music.id })
      .from(music)
      .where(and(inArray(music.id, ids), publicTrackFilter()))
    const allowed = new Set(rows.map((row) => row.id))
    return ids.filter((id) => allowed.has(id))
  } catch (error) {
    throw dbError('[FILTER_PUBLIC_TRACKS]', { count: ids.length }, error)
  }
}

const idsOf = (ids: number[]) => (ids.length ? ids : [-1])

/** Display names of the seeds a mix is built from (missing ids are absent). */
export const findSeedNames = async (seeds: SeedIds): Promise<SeedNames> => {
  try {
    const [artists, genres, animes] = await Promise.all([
      db
        .select({ id: artist.id, name: artist.name })
        .from(artist)
        .where(inArray(artist.id, idsOf(seeds.artistIds))),
      db
        .select({ id: genre.malId, name: genre.name })
        .from(genre)
        .where(inArray(genre.malId, idsOf(seeds.genreIds))),
      db
        .select({ id: anime.malId, name: anime.title })
        .from(anime)
        .where(inArray(anime.malId, idsOf(seeds.animeIds))),
    ])
    const toMap = (rows: { id: number; name: string }[]) =>
      new Map(rows.map((row) => [row.id, row.name]))
    return {
      artist: toMap(artists),
      genre: toMap(genres),
      anime: toMap(animes),
    }
  } catch (error) {
    throw dbError('[FIND_SEED_NAMES]', {}, error)
  }
}
