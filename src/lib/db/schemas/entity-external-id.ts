/**
 * @module lib/db/schemas/entity-external-id
 *
 * Ids of staff, characters and producers in external catalogs, one row per id.
 *
 * @remarks
 * Music artists keep theirs in
 * {@link module:lib/db/schemas/artist-external}.
 */
import {
  type AnyPgColumn,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
} from 'drizzle-orm/pg-core'

import { character } from '@db/schemas/character'
import { magazine } from '@db/schemas/magazine'
import { producer } from '@db/schemas/producer'
import { staff } from '@db/schemas/staff'

function externalIdTable(
  name: string,
  ownerColumn: string,
  owner: () => AnyPgColumn
) {
  return pgTable(
    name,
    {
      ownerId: integer(ownerColumn)
        .notNull()
        .references(owner, { onDelete: 'cascade' }),
      source: text('source').notNull(),
      value: text('value').notNull(),
    },
    (t) => [
      primaryKey({
        name: `${name}_pk`,
        columns: [t.ownerId, t.source, t.value],
      }),
      index(`${name}_source_value_idx`).on(t.source, t.value),
    ]
  )
}

/** External ids of a staff member (`staff_external_id` table). */
export const staffExternalId = externalIdTable(
  'staff_external_id',
  'staff_id',
  () => staff.malId
)

/** External ids of a character (`character_external_id` table). */
export const characterExternalId = externalIdTable(
  'character_external_id',
  'character_id',
  () => character.malId
)

/** External ids of a studio or magazine (`producer_external_id` table). */
export const producerExternalId = externalIdTable(
  'producer_external_id',
  'producer_id',
  () => producer.malId
)

export const magazineExternalId = externalIdTable(
  'magazine_external_id',
  'magazine_id',
  () => magazine.malId
)
