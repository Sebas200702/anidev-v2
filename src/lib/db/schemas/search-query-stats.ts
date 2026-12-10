/**
 * @module lib/db/schemas/search-query-stats
 *
 * Anonymous execution counter per canonical search path
 * (`search_query_stats` table). Feeds the indexing rule "a free-text search is
 * indexable after it ran N times" and, later, trending searches.
 *
 * @remarks
 * Privacy: stores only the canonical path (already public, query text
 * included) — never an IP, user id or any request identifier. Best-effort
 * writes on the search page; not on the catalog read path.
 */
import { integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

/**
 * Executions of one composed search URL (`search_query_stats` table).
 *
 * **Key columns:**
 * - `path` — Canonical composed path (e.g. `/search/anime/q-berserk`); primary key.
 * - `runs` — Times the search page was served for that path.
 * - `firstSeenAt` / `lastSeenAt` — Bounds of the activity window.
 */
export const searchQueryStats = pgTable('search_query_stats', {
  path: text('path').primaryKey(),
  runs: integer('runs').notNull().default(1),
  firstSeenAt: timestamp('first_seen_at').notNull().defaultNow(),
  lastSeenAt: timestamp('last_seen_at').notNull().defaultNow(),
})
