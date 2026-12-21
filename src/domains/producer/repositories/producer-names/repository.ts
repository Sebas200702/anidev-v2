/**
 * Data access for the names of a producer, split by the entity they name.
 *
 * @module domains/producer/repositories/producer-names/repository
 */
import { db } from '@db/client'
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { wrapDb } from '@shared/errors/db-errors'
import { isMagazineTitleSql } from '@search/repositories/search-producers'
import { sql } from 'drizzle-orm'
import type { ProducerNameRow } from '@producer/types/producer-names-repository-types'

/** Repository for `producer_title` rows classified as magazine or company. */
export const producerNamesRepository = {
  /**
   * Loads every title of a producer, `Default` first, flagging the ones that
   * name a magazine.
   *
   * @param malId - MyAnimeList producer id
   * @returns Titles with their type; `[]` when the producer has none
   * @throws {InfraError} On database failure
   */
  async getNames(malId: number): Promise<ProducerNameRow[]> {
    return wrapDb('[GET_PRODUCER_NAMES]', { malId }, async () => {
      const result = await db.execute<ProducerNameRow>(sql`
        SELECT t.title, t.type, ${isMagazineTitleSql(sql.raw('t'))} AS "isMagazine"
        FROM producer_title t
        WHERE t.producer_id = ${malId}
        ORDER BY (t.type <> ${DEFAULT_PRODUCER_TITLE_TYPE}), t.id`)
      return result.rows
    })
  },
}
