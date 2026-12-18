/**
 * Data access for the catalog sizes shown on the About page.
 *
 * @module domains/search/repositories/catalog-stats/repository
 */
import { db } from '@db/client'
import { sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import type { CatalogCounts, CatalogStatKind } from './types'

/** Table behind each catalog (fixed literals, never user input). */
export const CATALOG_STAT_TABLES: Record<CatalogStatKind, string> = {
  anime: 'anime',
  manga: 'manga',
  music: 'music',
  character: 'character',
}

/**
 * Reads row counts for the four catalogs.
 *
 * @remarks
 * Uses the planner estimate (`pg_class.reltuples`, refreshed by autovacuum),
 * which is a single catalog lookup instead of four sequential scans. A table
 * that was never analyzed reports `-1`/`0`, so only that table falls back to
 * an exact `count(*)`. The About page rounds the numbers, so an estimate is
 * accurate enough.
 */
export const catalogStatsRepository = {
  /**
   * @returns The row count of every catalog
   * @throws {InfraError} On database failure (`[CATALOG_STATS]`)
   */
  async getCounts(): Promise<CatalogCounts> {
    try {
      const names = Object.values(CATALOG_STAT_TABLES)
      const { rows } = await db.execute<{ relname: string; estimate: string }>(
        sql`select relname, reltuples::bigint as estimate
            from pg_class
            where relkind = 'r'
              and relnamespace = 'public'::regnamespace
              and relname in (${sql.join(
                names.map((name) => sql`${name}`),
                sql`, `
              )})`
      )
      const estimates = new Map(
        rows.map((row) => [row.relname, Number(row.estimate)])
      )
      const entries = await Promise.all(
        (
          Object.entries(CATALOG_STAT_TABLES) as [CatalogStatKind, string][]
        ).map(async ([kind, table]) => {
          const estimate = estimates.get(table) ?? 0
          if (estimate > 0) return [kind, estimate] as const
          const { rows: exact } = await db.execute<{ total: string }>(
            sql`select count(*)::bigint as total from ${sql.identifier(table)}`
          )
          return [kind, Number(exact[0]?.total ?? 0)] as const
        })
      )
      return Object.fromEntries(entries) as CatalogCounts
    } catch (error) {
      throw dbError('[CATALOG_STATS]', {}, error)
    }
  },
}
