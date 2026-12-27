/**
 * @module lib/db/schemas/entity-fact
 *
 * Repeatable facts (occupations, awards, founders...) of staff, artists,
 * characters and producers.
 *
 * @remarks
 * One table per entity with a real foreign key, all of the same shape: the
 * primary key is `(owner, kind, value)`, `position` orders the values of a kind
 * and `source` says where a row came from (`wikidata`, `biography`,
 * `animethemes`). A CHECK limits the kinds of each table.
 * `details` (staff and artists) lists the wins of an award:
 * `{ year?, work? }[]`.
 */
import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  check,
  integer,
  jsonb,
  type PgColumnBuilderBase,
  pgTable,
  primaryKey,
  smallint,
  text,
} from 'drizzle-orm/pg-core'

import { artist } from '@db/schemas/artist'
import { character } from '@db/schemas/character'
import { magazine } from '@db/schemas/magazine'
import { producer } from '@db/schemas/producer'
import { staff } from '@db/schemas/staff'

function factTable<Extra extends Record<string, PgColumnBuilderBase>>(
  name: string,
  ownerColumn: string,
  owner: () => AnyPgColumn,
  kinds: readonly string[],
  extra: Extra = {} as Extra
) {
  const list = sql.raw(kinds.map((kind) => `'${kind}'`).join(', '))
  return pgTable(
    name,
    {
      ownerId: integer(ownerColumn)
        .notNull()
        .references(owner, { onDelete: 'cascade' }),
      kind: text('kind').notNull(),
      value: text('value').notNull(),
      position: smallint('position').notNull().default(0),
      source: text('source').notNull(),
      ...extra,
    },
    (t) => [
      primaryKey({
        name: `${name}_pk`,
        columns: [t.ownerId, t.kind, t.value],
      }),
      check(`${name}_kind_check`, sql`${t.kind} IN (${list})`),
    ]
  )
}

/** Facts of a staff member (`staff_fact` table). */
export const staffFact = factTable(
  'staff_fact',
  'staff_id',
  () => staff.malId,
  [
    'occupation',
    'education',
    'agency',
    'award',
    'notable_work',
    'hobby',
    'alias',
  ],
  { details: jsonb('details') }
)

/** Facts of a music artist (`artist_fact` table). */
export const artistFact = factTable(
  'artist_fact',
  'artist_id',
  () => artist.id,
  ['occupation', 'genre', 'instrument', 'label', 'agency', 'award', 'alias'],
  { details: jsonb('details') }
)

/** Facts of a character (`character_fact` table). */
export const characterFact = factTable(
  'character_fact',
  'character_id',
  () => character.malId,
  [
    'occupation',
    'affiliation',
    'species',
    'like',
    'dislike',
    'hobby',
    'creator',
    'first_appearance',
    'alias',
  ]
)

/** Facts of a studio or magazine (`producer_fact` table). */
export const producerFact = factTable(
  'producer_fact',
  'producer_id',
  () => producer.malId,
  ['founder', 'parent', 'owner', 'alias']
)

export const magazineFact = factTable(
  'magazine_fact',
  'magazine_id',
  () => magazine.malId,
  ['founder', 'parent', 'owner', 'alias']
)
