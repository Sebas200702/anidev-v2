/**
 * Builds the count/page reads of one entity family from a SQL fragment.
 *
 * @module domains/seo/repositories/sitemap-entities/source
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql, type SQL } from 'drizzle-orm'
import type { SitemapEntityRow, SitemapEntitySource } from './types'

/**
 * @param label - Error label (`MANGA` → `[COUNT_SITEMAP_MANGA]`)
 * @param from - `FROM …` clause (with its `WHERE` floor) selecting `id` and `name`
 */
export const createEntitySource = (
  label: string,
  from: SQL
): SitemapEntitySource => ({
  async count() {
    try {
      const result = await db.execute<{ value: number }>(
        sql`SELECT count(*)::int AS value ${from}`
      )
      return result.rows[0]?.value ?? 0
    } catch (error) {
      throw dbError(`[COUNT_SITEMAP_${label}]`, {}, error)
    }
  },

  async page(offset, limit) {
    try {
      const result = await db.execute<SitemapEntityRow>(
        sql`SELECT e.id, e.name ${from} ORDER BY e.id LIMIT ${limit} OFFSET ${offset}`
      )
      return result.rows
    } catch (error) {
      throw dbError(`[GET_SITEMAP_${label}]`, { offset, limit }, error)
    }
  },
})
