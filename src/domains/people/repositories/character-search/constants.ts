/**
 * SQL constants of the character search.
 *
 * @module domains/people/repositories/character-search/constants
 * @remarks Fixed numeric literals, never input.
 */
import { sql } from 'drizzle-orm'

/** Tier of the cast of a title that *is* the query: after whole words. */
export const EXACT_TITLE_TIER = sql`1.5`

/** Tier of the cast of titles that only contain the query. */
export const TITLE_CAST_TIER = sql`4`
