/**
 * Fact and external id rows of staff and characters, one bounded query each.
 *
 * @module domains/people/repositories/entity-facts/repository
 */
import { db } from '@db/client'
import {
  characterExternalId,
  staffExternalId,
} from '@db/schemas/entity-external-id'
import { characterFact, staffFact } from '@db/schemas/entity-fact'
import { wrapDb } from '@shared/errors/db-errors'
import type { FactRow } from '@people/utils/entity-facts'
import type { ExternalIdRow } from '@people/utils/external-id-links'
import { asc, eq, sql } from 'drizzle-orm'

/** Most rows one page reads from a fact or id table. */
const ROW_LIMIT = 200

type FactTable = typeof staffFact | typeof characterFact
type IdTable = typeof staffExternalId | typeof characterExternalId

const facts = (table: FactTable, id: number): Promise<FactRow[]> =>
  wrapDb('[GET_ENTITY_FACTS]', { id }, async () => {
    return await db
      .select({
        kind: table.kind,
        value: table.value,
        // Through the whole row, so it reads `null` before the column exists.
        details: sql<unknown>`to_jsonb(${table}) -> 'details'`,
      })
      .from(table)
      .where(eq(table.ownerId, id))
      .orderBy(asc(table.kind), asc(table.position), asc(table.value))
      .limit(ROW_LIMIT)
  })

const externalIds = (table: IdTable, id: number): Promise<ExternalIdRow[]> =>
  wrapDb('[GET_ENTITY_IDS]', { id }, async () => {
    return await db
      .select({ source: table.source, value: table.value })
      .from(table)
      .where(eq(table.ownerId, id))
      .orderBy(asc(table.source), asc(table.value))
      .limit(ROW_LIMIT)
  })

/** Repository of the fact and external id tables of the people pages. */
export const entityFactsRepository = {
  getStaffFacts: (malId: number) => facts(staffFact, malId),
  getStaffIds: (malId: number) => externalIds(staffExternalId, malId),
  getCharacterFacts: (malId: number) => facts(characterFact, malId),
  getCharacterIds: (malId: number) => externalIds(characterExternalId, malId),
}
