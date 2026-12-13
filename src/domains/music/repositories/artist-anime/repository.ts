/**
 * Data access for the anime that use a song of an artist.
 *
 * @module domains/music/repositories/artist-anime/repository
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { musicArtist } from '@db/schemas/music-relations'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { dbError } from '@shared/errors/db-errors'
import { and, asc, countDistinct, desc, eq, sql } from 'drizzle-orm'

/** Anime linked to a theme of the artist, under the parental floor. */
const artistAnime = (artistId: number) =>
  and(
    eq(musicArtist.artistId, artistId),
    safeAnimeFloor(anime.malId, anime.rating)
  )

/**
 * Repository of the anime of an artist (`music_artist` → `anime_music` →
 * `anime`).
 *
 * @remarks Adult anime are never listed or counted, so the total always
 * matches the cards the page can render.
 */
export const artistAnimeRepository = {
  /**
   * Loads one page of anime ids, most popular (members) first.
   *
   * @param artistId - Internal artist id
   * @param page - `{ page, limit }`, page from 1
   * @returns MAL ids, one per anime
   * @throws {InfraError} On database failure
   */
  async findAnimeIds(
    artistId: number,
    { page, limit }: { page: number; limit: number }
  ): Promise<number[]> {
    try {
      const rows = await db
        .selectDistinct({ malId: anime.malId, members: anime.members })
        .from(musicArtist)
        .innerJoin(animeMusic, eq(animeMusic.musicId, musicArtist.musicId))
        .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
        .where(artistAnime(artistId))
        .orderBy(sql`${desc(anime.members)} nulls last`, asc(anime.malId))
        .limit(limit)
        .offset((page - 1) * limit)
      return rows.map(({ malId }) => malId)
    } catch (error) {
      throw dbError('[FIND_ARTIST_ANIME_IDS]', { artistId, page, limit }, error)
    }
  },

  /**
   * Counts the anime that use a song of the artist.
   *
   * @param artistId - Internal artist id
   * @returns Distinct visible anime (`0` when none)
   * @throws {InfraError} On database failure
   */
  async count(artistId: number): Promise<number> {
    try {
      const [row] = await db
        .select({ value: countDistinct(anime.malId) })
        .from(musicArtist)
        .innerJoin(animeMusic, eq(animeMusic.musicId, musicArtist.musicId))
        .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
        .where(artistAnime(artistId))
      return row?.value ?? 0
    } catch (error) {
      throw dbError('[COUNT_ARTIST_ANIME]', { artistId }, error)
    }
  },
}
