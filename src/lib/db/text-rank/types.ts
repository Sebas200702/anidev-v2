/**
 * Types of the search relevance ranking.
 *
 * @module lib/db/text-rank/types
 */
import type { SQL } from 'drizzle-orm'

/** Normalized forms of a search query. */
export type SearchTerms = {
  /** Accent- and case-folded query */
  text: string
  /** Words of the query joined by one space, in query order */
  key: string
  /** Distinct words of the query */
  words: string[]
}

/** Ranking expressions of one result row, in priority order. */
export type RelevanceOrderParts = {
  /** Match tier, lower is closer (`0` exact … `4` indirect) */
  tier: SQL
  /** Popularity, higher first (members, works, …) */
  popularity: SQL
  /** `pg_trgm` similarity to the query, higher first */
  similarity: SQL
  /** Length of the displayed text, shorter first */
  length: SQL
  /** Unique key, so `LIMIT`/`OFFSET` pages never shuffle */
  id: SQL
}

/** Extra texts of a row kept in a related table (synonyms, alt titles…). */
export type RelatedTexts = {
  /** The related table */
  from: SQL
  /** Its text column */
  text: SQL
  /** Correlation with the outer row (`synonym.anime_id = anime.mal_id`) */
  where: SQL
}
