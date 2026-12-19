/**
 * SQL that re-parents the rows of a table whose key is unique per user.
 *
 * @module lib/auth/link-anonymous/reparent-newest-wins
 */
import { getTableName, sql, type SQL } from 'drizzle-orm'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'

/** A table keyed by `(user_id, ...keys)` with an `updated_at` to rank rows. */
export interface NewestWinsTable {
  table: PgTable
  userId: PgColumn
  /** Key columns besides the user; empty when the user id is the whole key. */
  keys: PgColumn[]
  updatedAt: PgColumn
}

const ident = (name: string) => sql.identifier(name)

const sameKey = (keys: PgColumn[]): SQL =>
  keys.length === 0
    ? sql`true`
    : sql.join(
        keys.map((key) => sql`a.${ident(key.name)} = n.${ident(key.name)}`),
        sql` and `
      )

/**
 * Statements that move the rows of `anonymousId` to `newId`, keeping the row
 * with the newest `updated_at` when both own the same key.
 *
 * @remarks
 * 1. The account's row goes when the anonymous one is strictly newer.
 * 2. Any anonymous row still colliding with an account row goes (the account
 *    row is newer or equal).
 * 3. The remaining anonymous rows change owner. A plain `UPDATE` through SQL
 *    leaves `updated_at` untouched, unlike Drizzle's `$onUpdate` setter.
 */
export const reparentNewestWins = (
  { table, userId, keys, updatedAt }: NewestWinsTable,
  anonymousId: string,
  newId: string
): SQL[] => {
  const t = ident(getTableName(table))
  const uid = ident(userId.name)
  const ts = ident(updatedAt.name)
  return [
    sql`delete from ${t} n using ${t} a
      where n.${uid} = ${newId} and a.${uid} = ${anonymousId}
      and ${sameKey(keys)} and a.${ts} > n.${ts}`,
    sql`delete from ${t} a using ${t} n
      where a.${uid} = ${anonymousId} and n.${uid} = ${newId}
      and ${sameKey(keys)}`,
    sql`update ${t} set ${uid} = ${newId} where ${uid} = ${anonymousId}`,
  ]
}
