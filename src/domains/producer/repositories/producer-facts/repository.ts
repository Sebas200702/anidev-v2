/**
 * Fact and external id rows of a studio or magazine, one bounded query each.
 *
 * @module domains/producer/repositories/producer-facts/repository
 */
import { db } from '@db/client'
import { producerExternalId } from '@db/schemas/entity-external-id'
import { producerFact } from '@db/schemas/entity-fact'
import type { FactRow } from '@people/utils/entity-facts'
import type { ExternalIdRow } from '@people/utils/external-id-links'
import { wrapDb } from '@shared/errors/db-errors'
import { asc, eq } from 'drizzle-orm'

/** Most rows one page reads from a fact or id table. */
const ROW_LIMIT = 200

/** Repository of the fact and external id tables of producers. */
export const producerFactsRepository = {
  /** @throws {InfraError} On database failure */
  async getFacts(malId: number): Promise<FactRow[]> {
    return wrapDb('[GET_PRODUCER_FACTS]', { malId }, async () => {
      return await db
        .select({ kind: producerFact.kind, value: producerFact.value })
        .from(producerFact)
        .where(eq(producerFact.ownerId, malId))
        .orderBy(
          asc(producerFact.kind),
          asc(producerFact.position),
          asc(producerFact.value)
        )
        .limit(ROW_LIMIT)
    })
  },

  /** @throws {InfraError} On database failure */
  async getExternalIds(malId: number): Promise<ExternalIdRow[]> {
    return wrapDb('[GET_PRODUCER_IDS]', { malId }, async () => {
      return await db
        .select({
          source: producerExternalId.source,
          value: producerExternalId.value,
        })
        .from(producerExternalId)
        .where(eq(producerExternalId.ownerId, malId))
        .orderBy(asc(producerExternalId.source), asc(producerExternalId.value))
        .limit(ROW_LIMIT)
    })
  },
}
