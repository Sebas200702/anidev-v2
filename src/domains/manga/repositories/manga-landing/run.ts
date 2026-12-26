/**
 * Shared helpers of the manga landing queries.
 *
 * @module domains/manga/repositories/manga-landing/run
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
