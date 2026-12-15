/**
 * EXISTS filters on the anime link tables (genre, demographic, producer).
 *
 * @module domains/anime/repositories/anime-list/relation-filters
 */
import { anime } from '@db/schemas/anime'
import { animeProducer } from '@db/schemas/anime-entity-relations'
import { demographic as demographicTable } from '@db/schemas/anime-taxonomy'
import {
  animeDemographic,
  animeGenre,
} from '@db/schemas/anime-taxonomy-relations'
import { inArray, sql, type SQL } from 'drizzle-orm'
import type { AnimeListFilterParams } from './filters.types'

/**
 * EXISTS filters on the genre, demographic and producer link tables.
 *
 * @remarks
 * EXISTS, not a join: an anime tagged twice must not be listed twice.
 */
export const buildRelationFilters = (
  genreIds: AnimeListFilterParams['genreIds'],
  demographic: AnimeListFilterParams['demographic'],
  producer: AnimeListFilterParams['producer'],
  producerRole: AnimeListFilterParams['producerRole']
): SQL[] => {
  const filters: SQL[] = []

  if (genreIds) {
    // No resolved id means no anime can carry the requested genre names.
    filters.push(
      genreIds.length
        ? sql`EXISTS (
        SELECT 1 FROM ${animeGenre}
        WHERE ${animeGenre.animeId} = ${anime.malId}
        AND ${inArray(animeGenre.genreId, [...genreIds])}
      )`
        : sql`false`
    )
  }

  if (demographic?.length) {
    filters.push(
      sql`EXISTS (
        SELECT 1 FROM ${animeDemographic}
        JOIN ${demographicTable}
          ON ${demographicTable.malId} = ${animeDemographic.demographicId}
        WHERE ${animeDemographic.animeId} = ${anime.malId}
        AND ${inArray(demographicTable.name, demographic)}
      )`
    )
  }

  if (producer?.length) {
    filters.push(
      sql`EXISTS (
        SELECT 1 FROM ${animeProducer}
        WHERE ${animeProducer.animeId} = ${anime.malId}
        AND ${inArray(animeProducer.producerId, producer)}
        ${producerRole ? sql`AND ${animeProducer.role} = ${producerRole}` : sql``}
      )`
    )
  }

  return filters
}
