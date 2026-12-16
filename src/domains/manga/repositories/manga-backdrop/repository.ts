/**
 * Data access for the artwork behind the banner of printed-media pages.
 *
 * @module domains/manga/repositories/manga-backdrop/repository
 */
import { ANIME_BACKDROP_CANDIDATE_LIMIT } from '@anime/constants'
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { manga } from '@db/schemas/manga'
import { mangaMedia } from '@db/schemas/manga-media'
import { dbError } from '@shared/errors/db-errors'
import { and, desc, eq, inArray, not, sql } from 'drizzle-orm'

/** Repository of manga banners and of the anime that share a manga title. */
export const mangaBackdropRepository = {
  /**
   * Finds the manga with a stored banner that has the most members.
   *
   * @param mangaIds - Candidate manga MAL ids
   * @returns The manga id, or `undefined` when none has a banner
   * @throws {InfraError} On database failure
   *
   * @remarks Only 82 manga have a banner, so most calls answer `undefined`.
   */
  async findBannerMangaId(mangaIds: number[]): Promise<number | undefined> {
    if (mangaIds.length === 0) return undefined
    try {
      const [row] = await db
        .select({ mangaId: manga.malId })
        .from(manga)
        .innerJoin(mangaMedia, eq(mangaMedia.mangaId, manga.malId))
        .where(
          and(
            inArray(manga.malId, mangaIds),
            eq(mangaMedia.mediaType, 'banner')
          )
        )
        .orderBy(sql`${manga.members} desc nulls last`)
        .limit(1)
      return row?.mangaId
    } catch (error) {
      throw dbError('[FIND_MANGA_BANNER]', { mangaIds }, error)
    }
  },

  /**
   * Finds the anime named exactly like a manga (case-insensitive), the
   * adaptation when no relation links them.
   *
   * @param mangaIds - Manga MAL ids whose titles are matched
   * @returns Up to {@link ANIME_BACKDROP_CANDIDATE_LIMIT} anime ids, most
   * members first (adult anime are excluded here, so they never crowd out safe candidates)
   * @throws {InfraError} On database failure
   *
   * @remarks Served by `anime_title_lower_idx`.
   */
  async findAnimeIdsByTitle(mangaIds: number[]): Promise<number[]> {
    if (mangaIds.length === 0) return []
    try {
      const rows = await db
        .selectDistinct({ malId: anime.malId, members: anime.members })
        .from(manga)
        .innerJoin(anime, sql`lower(${anime.title}) = lower(${manga.title})`)
        .where(and(inArray(manga.malId, mangaIds), not(anime.isAdult)))
        .orderBy(sql`${anime.members} desc nulls last`, desc(anime.malId))
        .limit(ANIME_BACKDROP_CANDIDATE_LIMIT)
      return rows.map(({ malId }) => malId)
    } catch (error) {
      throw dbError('[FIND_MANGA_ANIME_BY_TITLE]', { mangaIds }, error)
    }
  },
}
