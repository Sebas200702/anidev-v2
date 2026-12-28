/**
 * Query runner and value list of the anime landing queries.
 *
 * @module domains/anime/repositories/anime-landing/run
 */
import { db } from '@db/client'
import { wrapDb } from '@shared/errors/db-errors'
import { sql, type SQL } from 'drizzle-orm'

export const list = (values: readonly string[]): SQL =>
  sql.join(
    values.map((value) => sql`${value}`),
    sql`, `
  )

export const run = async <T>(label: string, query: SQL): Promise<T[]> =>
  wrapDb(label, {}, async () => (await db.execute(query)).rows as T[])
