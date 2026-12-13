/**
 * Data access for the anime artwork used as an entity page backdrop.
 *
 * @module domains/anime/repositories/anime-backdrop/repository
 */
import { ANIME_BACKDROP_MEDIA_TYPES } from '@anime/constants'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMedia } from '@db/schemas/anime-media'
import { dbError } from '@shared/errors/db-errors'
import { and, eq, inArray, sql } from 'drizzle-orm'
import type { AnimeBackdropRow } from './types'

/** Repository of the best backdrop among a set of anime. */
export const animeBackdropRepository = {
  /**
   * Finds the anime with artwork that has the most members, and which of its
   * backdrop media types to serve.
   *
   * @param animeIds - Candidate anime MAL ids
   * @returns The pick (background before banner), or `undefined` when no
   * candidate is visible under the parental floor and has artwork
   * @throws {InfraError} On database failure
   *
   * @remarks
   * Reads `anime_media` rows, so the URL built from the pick points at a
   * file that exists.
   */
  async findBest(animeIds: number[]): Promise<AnimeBackdropRow | undefined> {
    if (animeIds.length === 0) return undefined
    try {
      const [row] = await db
        .select({ animeId: anime.malId, mediaType: animeMedia.mediaType })
        .from(anime)
        .innerJoin(animeMedia, eq(animeMedia.animeId, anime.malId))
        .where(
          and(
            inArray(anime.malId, animeIds),
            inArray(animeMedia.mediaType, [...ANIME_BACKDROP_MEDIA_TYPES]),
            safeAnimeFloor(anime.malId, anime.rating)
          )
        )
        .orderBy(
          sql`${anime.members} desc nulls last`,
          sql`(${animeMedia.mediaType} = ${ANIME_BACKDROP_MEDIA_TYPES[0]}) desc`
        )
        .limit(1)
      return row as AnimeBackdropRow | undefined
    } catch (error) {
      throw dbError('[FIND_BEST_ANIME_BACKDROP]', { animeIds }, error)
    }
  },
}
