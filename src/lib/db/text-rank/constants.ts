/**
 * Constants of the search relevance ranking.
 *
 * @module lib/db/text-rank/constants
 */

/** Most query words that take part in the word tiers (longer input is cut). */
export const SEARCH_MAX_WORDS = 8

/**
 * Regex anchor of a word start (PostgreSQL ARE `\m`). Several times faster
 * than an explicit `(^|[^[:alnum:]])` group on the per-row hot path.
 */
export const WORD_START = String.raw`\m`

/** Regex anchor of a word end (PostgreSQL ARE `\M`). */
export const WORD_END = String.raw`\M`

/** Tier of a row found only indirectly (e.g. through its anime's title). */
export const INDIRECT_MATCH_TIER = 4

/** Tier of a row whose text merely contains the query. */
export const CONTAINS_MATCH_TIER = 3
