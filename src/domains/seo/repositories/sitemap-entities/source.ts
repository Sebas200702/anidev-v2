/**
 * Builds the reads of one entity family.
 *
 * @module domains/seo/repositories/sitemap-entities/source
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql, type SQL } from 'drizzle-orm'
import type {
  SitemapEntityRow,
  SitemapKeysetSource,
  SitemapListSource,
  SitemapPageLayout,
} from './types'

/** Upper bound of a list family; the sitemap protocol allows 50k URLs a file. */
const LIST_LIMIT = 100_000

/** Table, id/name columns and floor of a family backed by one indexed table. */
export type KeysetDefinition = {
  table: SQL
  id: SQL
  name: SQL
  /** Parental floor and other row filters; must match a partial index. */
  where: SQL
}

type LayoutRow = { boundaries: number[] | null; has_tail: boolean }

/**
 * Family paged by id range.
 *
 * @remarks
 * The layout walks the index once, `pageSize - 1` entries per recursive step
 * (an index-only skip), instead of scanning with `row_number()` or counting.
 */
export const createKeysetSource = (
  label: string,
  { table, id, name, where }: KeysetDefinition
): SitemapKeysetSource => ({
  async layout(pageSize): Promise<SitemapPageLayout> {
    const skip = pageSize - 1
    try {
      const result = await db.execute<LayoutRow>(sql`
        WITH RECURSIVE b(id) AS (
          SELECT (SELECT ${id} FROM ${table} WHERE ${where}
            ORDER BY ${id} OFFSET ${skip} LIMIT 1)
          UNION ALL
          SELECT (SELECT ${id} FROM ${table} WHERE ${where} AND ${id} > b.id
            ORDER BY ${id} OFFSET ${skip} LIMIT 1)
          FROM b WHERE b.id IS NOT NULL
        )
        SELECT array_agg(b.id ORDER BY b.id) FILTER (WHERE b.id IS NOT NULL) AS boundaries,
          EXISTS (
            SELECT 1 FROM ${table} WHERE ${where}
              AND ${id} > COALESCE((SELECT max(b2.id) FROM b b2), -2147483648)
          ) AS has_tail
        FROM b`)
      const row = result.rows[0]
      return { boundaries: row?.boundaries ?? [], hasTail: !!row?.has_tail }
    } catch (error) {
      throw dbError(`[LAYOUT_SITEMAP_${label}]`, { pageSize }, error)
    }
  },

  async after(afterId, limit, untilId = null) {
    const lower = afterId === null ? sql`` : sql` AND ${id} > ${afterId}`
    const upper = untilId === null ? sql`` : sql` AND ${id} <= ${untilId}`
    const bound = sql`${lower}${upper}`
    try {
      const result = await db.execute<SitemapEntityRow>(
        sql`SELECT ${id} AS id, ${name} AS name FROM ${table}
          WHERE ${where}${bound} ORDER BY ${id} LIMIT ${limit}`
      )
      return result.rows
    } catch (error) {
      throw dbError(
        `[GET_SITEMAP_${label}]`,
        { afterId, untilId, limit },
        error
      )
    }
  },
})

/**
 * Small family read in one query.
 *
 * @param from - `FROM …` clause (with its floor) exposing `e.id` and `e.name`
 */
export const createListSource = (
  label: string,
  from: SQL
): SitemapListSource => ({
  async all() {
    try {
      const result = await db.execute<SitemapEntityRow>(
        sql`SELECT e.id, e.name ${from} ORDER BY e.id LIMIT ${LIST_LIMIT}`
      )
      return result.rows
    } catch (error) {
      throw dbError(`[LIST_SITEMAP_${label}]`, {}, error)
    }
  },
})
