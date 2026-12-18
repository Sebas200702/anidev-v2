/**
 * Reads the catalog rows a user marked as favourites.
 *
 * @module domains/user/repositories/favorites/repository
 * @remarks
 * Adult titles are left out, like in every other list. Rows come in catalog
 * order; callers sort them by the stored ids.
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { genre } from '@db/schemas/anime-taxonomy'
import { manga } from '@db/schemas/manga'
import { music } from '@db/schemas/music'
import { dbError } from '@shared/errors/db-errors'
import { and, eq, inArray } from 'drizzle-orm'

export const favoritesRepository = {
  async getAnime(ids: number[]) {
    if (ids.length === 0) return []
    try {
      return await db
        .select({
          malId: anime.malId,
          title: anime.title,
          score: anime.score,
          type: anime.type,
          status: anime.status,
          year: anime.year,
          season: anime.season,
          episodes: anime.episodes,
          rank: anime.rank,
        })
        .from(anime)
        .where(and(inArray(anime.malId, ids), eq(anime.isAdult, false)))
    } catch (error) {
      throw dbError('[FAVORITE_ANIME]', { ids }, error)
    }
  },

  async getManga(ids: number[]) {
    if (ids.length === 0) return []
    try {
      return await db
        .select()
        .from(manga)
        .where(and(inArray(manga.malId, ids), eq(manga.isAdult, false)))
    } catch (error) {
      throw dbError('[FAVORITE_MANGA]', { ids }, error)
    }
  },

  async getMusic(ids: number[]) {
    if (ids.length === 0) return []
    try {
      return await db
        .select()
        .from(music)
        .where(and(inArray(music.id, ids), eq(music.isSafe, true)))
    } catch (error) {
      throw dbError('[FAVORITE_MUSIC]', { ids }, error)
    }
  },

  /** Names of the genres, by id. */
  async getGenreNames(ids: number[]): Promise<Map<number, string>> {
    if (ids.length === 0) return new Map()
    try {
      const rows = await db
        .select({ id: genre.malId, name: genre.name })
        .from(genre)
        .where(inArray(genre.malId, ids))
      return new Map(rows.map(({ id, name }) => [id, name]))
    } catch (error) {
      throw dbError('[FAVORITE_GENRES]', { ids }, error)
    }
  },
}
