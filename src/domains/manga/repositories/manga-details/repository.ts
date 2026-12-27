/**
 * Data access for the printed-media (manga) detail query.
 *
 * @module domains/manga/repositories/manga-details/repository
 */
import { db } from '@db/client'
import { manga } from '@db/schemas/manga'
import { mangaExternalLink } from '@db/schemas/external-link'
import {
  mangaProducer,
  mangaRelation,
  mangaStaff,
} from '@db/schemas/manga-relations'
import { staff } from '@db/schemas/staff'
import { magazine } from '@db/schemas/magazine'
import { producerTitle } from '@db/schemas/producer'
import { isMagazineNameSql } from '@producer/repositories/producer-names'
import { wrapDb } from '@shared/errors/db-errors'
import { agreesWithSerializationSql } from './serialization-sql'
import { buildMangaDetailFilter, buildRelatedFilter } from './filters'
import { and, asc, eq, sql } from 'drizzle-orm'
import type {
  MangaDB,
  MangaExternalLinkDB,
  MangaProducerDB,
  MangaRelationsDB,
  MangaStaffDB,
} from '@manga/types'

/**
 * Repository that loads a printed work with everything its detail page needs.
 *
 * @remarks
 * The cast and the staff are the **shared** entities of the anime domain, so
 * the join also returns their names; the media (cover) is resolved by the
 * media service, not here.
 */
export const mangaDetailsRepository = {
  /**
   * Loads the work row.
   *
   * @param mangaId - MyAnimeList id of the work
   * @returns The work or `null` when it does not exist or is adult (`safe` floor)
   * @throws {InfraError} On database failure
   */
  async getManga(mangaId: number): Promise<MangaDB | null> {
    return wrapDb('[GET_MANGA]', { mangaId }, async () => {
      const rows = await db
        .select({ manga })
        .from(manga)
        .where(buildMangaDetailFilter(mangaId))
        .limit(1)
      return rows[0]?.manga ?? null
    })
  },

  /** Loads the staff of a work (authors, artists, editors) with their names. */
  async getStaff(
    mangaId: number
  ): Promise<(MangaStaffDB & { name: string })[]> {
    return wrapDb('[GET_MANGA_STAFF]', { mangaId }, async () => {
      return await db
        .select({
          mangaId: mangaStaff.mangaId,
          staffId: mangaStaff.staffId,
          role: mangaStaff.role,
          name: staff.name,
        })
        .from(mangaStaff)
        .innerJoin(staff, eq(staff.malId, mangaStaff.staffId))
        .where(eq(mangaStaff.mangaId, mangaId))
        .orderBy(asc(mangaStaff.role), asc(staff.name))
    })
  },

  /** Loads the publishers of a work with the company names. */
  async getPublishers(
    mangaId: number
  ): Promise<(MangaProducerDB & { name: string })[]> {
    return wrapDb('[GET_MANGA_PUBLISHERS]', { mangaId }, async () => {
      // El nombre de la editorial no está en `producer` (ahí van sus metadatos)
      // sino en `producer_title`: se toma el título por defecto que nombra una
      // revista. Un mismo id puede ser también un estudio de anime (id 2 =
      // Young Animal y Kyoto Animation), cuyo nombre no es el de la editorial.
      const rows = await db
        .select({
          mangaId: mangaProducer.mangaId,
          producerId: mangaProducer.producerId,
          role: mangaProducer.role,
          name: sql<string>`coalesce(${magazine.name}, ${producerTitle.title})`,
        })
        .from(mangaProducer)
        .innerJoin(
          producerTitle,
          and(
            eq(producerTitle.producerId, mangaProducer.producerId),
            eq(producerTitle.type, 'Default'),
            sql`${isMagazineNameSql(sql.raw('producer_title'))}`
          )
        )
        .leftJoin(magazine, eq(magazine.malId, mangaProducer.producerId))
        .where(
          and(eq(mangaProducer.mangaId, mangaId), agreesWithSerializationSql())
        )
      const seen = new Set<string>()
      return rows
        .filter(({ producerId, role }) => {
          const key = `${producerId}:${role}`
          if (seen.has(key)) return false
          seen.add(key)
          return true
        })
        .map((row) => ({ ...row, name: row.name ?? '' }))
    })
  },

  /** Loads the related works (id + title + relation type). */
  async getRelated(
    mangaId: number
  ): Promise<(MangaRelationsDB & { title: string })[]> {
    return wrapDb('[GET_MANGA_RELATED]', { mangaId }, async () => {
      return await db
        .select({
          mangaId: mangaRelation.mangaId,
          relatedMangaId: mangaRelation.relatedMangaId,
          relationType: mangaRelation.relationType,
          title: manga.title,
        })
        .from(mangaRelation)
        .innerJoin(manga, eq(manga.malId, mangaRelation.relatedMangaId))
        .where(buildRelatedFilter(mangaId))
    })
  },

  /** Loads the external links of a work. */
  async getExternalLinks(mangaId: number): Promise<MangaExternalLinkDB[]> {
    return wrapDb('[GET_MANGA_EXTERNAL_LINKS]', { mangaId }, async () => {
      return await db
        .select()
        .from(mangaExternalLink)
        .where(eq(mangaExternalLink.mangaId, mangaId))
    })
  },
}
