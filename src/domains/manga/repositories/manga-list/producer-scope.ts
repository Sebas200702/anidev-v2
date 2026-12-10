/**
 * Producer-link conditions for the printed-media (manga) list: the
 * server-side producer scope and the serialization-magazine filter.
 *
 * @module domains/manga/repositories/manga-list/producer-scope
 */
import { db } from '@db/client'
import { manga } from '@db/schemas/manga'
import { mangaProducer } from '@db/schemas/manga-relations'
import { MANGA_MAGAZINE_ROLE } from '@manga/constants'
import { and, eq, inArray, type SQL } from 'drizzle-orm'
import type { MangaFilters } from '@manga/types'

/**
 * Builds the `manga_producer` subquery conditions.
 *
 * @param filters - `producerId` (any role) and `magazine` (serialization only)
 * @returns `IN` subquery fragments, empty when neither filter is set
 * @remarks Both are `mal_id IN (…)` subqueries, so a work linked several
 *   times never multiplies rows; a work matches when it is serialized in
 *   ANY of the given magazines.
 *
 * @example
 * ```ts
 * buildMangaProducerConditions({ magazine: [83, 1234] })
 * ```
 */
export const buildMangaProducerConditions = ({
  producerId,
  magazine,
}: Pick<MangaFilters, 'producerId' | 'magazine'>): SQL[] => {
  const conditions: SQL[] = []

  if (producerId) {
    conditions.push(
      inArray(
        manga.malId,
        db
          .select({ id: mangaProducer.mangaId })
          .from(mangaProducer)
          .where(eq(mangaProducer.producerId, producerId))
      )
    )
  }
  if (magazine?.length) {
    conditions.push(
      inArray(
        manga.malId,
        db
          .select({ id: mangaProducer.mangaId })
          .from(mangaProducer)
          .where(
            and(
              eq(mangaProducer.role, MANGA_MAGAZINE_ROLE),
              inArray(mangaProducer.producerId, magazine)
            )
          )
      )
    )
  }

  return conditions
}
