/**
 * Builders for link source entries: an id on its own entity or on an
 * external-ids table that joins back to it.
 *
 * @module domains/people/repositories/description-links/source-builders
 */
import { sql, type SQL } from 'drizzle-orm'
import type { AnyPgColumn, AnyPgTable } from 'drizzle-orm/pg-core'

/** One id column and how its row reaches the entity. */
export interface LinkSource {
  /** Column holding the external id (cast to text in the result). */
  ref: AnyPgColumn
  /** Table that owns `ref`. */
  from: AnyPgTable
  /** Join of `from` to the entity table; absent when `ref` is on it. */
  join?: SQL
  /** Entity table. */
  entity: AnyPgTable
  /** Column with the entity's AniDev id. */
  id: AnyPgColumn
  /** Column with the name or title the slug comes from. */
  name: AnyPgColumn
  /** Extra visibility filter. */
  where?: SQL
}

export const external = (
  from: AnyPgTable,
  ref: AnyPgColumn,
  fk: AnyPgColumn,
  entity: AnyPgTable,
  id: AnyPgColumn,
  name: AnyPgColumn,
  where?: SQL
): LinkSource => ({
  ref,
  from,
  join: sql`${id} = ${fk}`,
  entity,
  id,
  name,
  where,
})

export const own = (
  entity: AnyPgTable,
  id: AnyPgColumn,
  name: AnyPgColumn,
  where?: SQL
): LinkSource => ({
  ref: id,
  from: entity,
  entity,
  id,
  name,
  where,
})
