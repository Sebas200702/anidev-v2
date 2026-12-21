/**
 * Data access for the relations of a printed work, with the anime that share
 * a related id.
 *
 * @module domains/manga/repositories/manga-related/repository
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { manga } from '@db/schemas/manga'
import { mangaRelation } from '@db/schemas/manga-relations'
import { isAdultMangaCondition } from '@manga/repositories/manga-details'
import { wrapDb } from '@shared/errors/db-errors'
import { eq, sql } from 'drizzle-orm'
import type { MangaRelationRow } from '@manga/types/manga-related-repository-types'

/**
 * Repository of `manga_relation` rows for the detail page.
 *
 * @remarks
 * Some scraped relations hold an **anime** id: the row's `related_manga_id`
 * satisfies the foreign key only because an unrelated manga has that same
 * number (Berserk "relates" to Pita-Ten, manga `33`, while anime `33` is
 * Kenpuu Denki Berserk). The anime titles are loaded so the mapper can tell
 * the two apart; see `mappers/manga-related`. Adult manga are flagged, not
 * filtered, since the same id may be a visible anime.
 */
export const mangaRelatedRepository = {
  /**
   * Loads every relation of a work, flagging the adult manga targets.
   *
   * @param mangaId - MyAnimeList id of the work
   * @returns Relation rows with the manga target and the same-id anime
   * @throws {InfraError} On database failure
   */
  async getRelationRows(mangaId: number): Promise<MangaRelationRow[]> {
    return wrapDb('[GET_MANGA_RELATION_ROWS]', { mangaId }, async () => {
      const rows = await db
        .select({
          relationType: mangaRelation.relationType,
          target: manga,
          isAdult: sql<boolean>`${isAdultMangaCondition()}`,
          animeTitle: anime.title,
          animeTitleEnglish: anime.titleEnglish,
        })
        .from(mangaRelation)
        .innerJoin(manga, eq(manga.malId, mangaRelation.relatedMangaId))
        .leftJoin(anime, eq(anime.malId, mangaRelation.relatedMangaId))
        .where(eq(mangaRelation.mangaId, mangaId))
      return rows.map(
        ({ relationType, target, isAdult, animeTitle, animeTitleEnglish }) => ({
          relationType,
          target,
          isAdult,
          anime:
            animeTitle === null
              ? null
              : { title: animeTitle, titleEnglish: animeTitleEnglish },
        })
      )
    })
  },
}
