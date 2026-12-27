/**
 * Data access for a single producer.
 *
 * @module domains/producer/repositories/producer-details/repository
 */
import { db } from '@db/client'
import { producerExternalLink } from '@db/schemas/entity-external-link'
import { producer, producerTitle } from '@db/schemas/producer'
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import type { StoredLink } from '@people/utils/external-links'
import { wrapDb } from '@shared/errors/db-errors'
import { asc, eq, sql } from 'drizzle-orm'
import { safeCreditsSql } from '@producer/repositories/producer-credits'
import type {
  ProducerCreditCountRow,
  ProducerRow,
  ProducerTitleRow,
} from '@producer/types/producer-details-repository-types'

/** Repository for the producer row, its titles and its credit counts. */
export const producerDetailsRepository = {
  /**
   * Loads the producer row.
   *
   * @param malId - MyAnimeList producer id
   * @returns The row, or `undefined` when it does not exist
   * @throws {InfraError} On database failure
   */
  async getProducer(malId: number): Promise<ProducerRow | undefined> {
    return wrapDb('[GET_PRODUCER]', { malId }, async () => {
      const rows = await db
        .select({
          malId: producer.malId,
          established: producer.established,
          about: producer.about,
          website: producer.website,
          country: producer.country,
          nameNative: producer.nameNative,
          headquarters: producer.headquarters,
          publisher: producer.publisher,
          demographic: producer.demographic,
        })
        .from(producer)
        .where(eq(producer.malId, malId))
        .limit(1)
      return rows[0]
    })
  },

  /**
   * Loads every title, the `Default` one first.
   *
   * @param malId - MyAnimeList producer id
   * @returns Titles with their type
   * @throws {InfraError} On database failure
   */
  async getTitles(malId: number): Promise<ProducerTitleRow[]> {
    return wrapDb('[GET_PRODUCER_TITLES]', { malId }, async () => {
      return await db
        .select({ title: producerTitle.title, type: producerTitle.type })
        .from(producerTitle)
        .where(eq(producerTitle.producerId, malId))
        .orderBy(
          sql`${producerTitle.type} <> ${DEFAULT_PRODUCER_TITLE_TYPE}`,
          asc(producerTitle.title)
        )
    })
  },

  /**
   * Loads the external links of the producer.
   *
   * @throws {InfraError} On database failure
   */
  async getLinks(malId: number): Promise<StoredLink[]> {
    return wrapDb('[GET_PRODUCER_LINKS]', { malId }, async () => {
      return await db
        .select({
          site: producerExternalLink.site,
          url: producerExternalLink.url,
        })
        .from(producerExternalLink)
        .where(eq(producerExternalLink.producerId, malId))
        .orderBy(asc(producerExternalLink.site), asc(producerExternalLink.url))
    })
  },

  /**
   * Counts the visible (parental `safe`) credited works per role across anime
   * and manga, matching what the `/anime` and `/manga` sub-routes list.
   *
   * @param malId - MyAnimeList producer id
   * @returns One row per role with at least one credit
   * @throws {InfraError} On database failure
   */
  async getCreditCounts(malId: number): Promise<ProducerCreditCountRow[]> {
    return wrapDb('[GET_PRODUCER_CREDITS]', { malId }, async () => {
      const result = await db.execute<ProducerCreditCountRow>(sql`
        SELECT role, count(*)::int AS works
        FROM (${safeCreditsSql({ producerId: malId })}) c GROUP BY role`)
      return result.rows
    })
  },
}
