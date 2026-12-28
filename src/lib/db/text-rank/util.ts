/**
 * SQL builders that rank search results by how closely they match the query.
 *
 * @module lib/db/text-rank/util
 * @remarks
 * A result's **tier** says how it matches: `0` its text *is* the query
 * (once both are folded by `search_fold()`), or has the same words in any
 * order ("Hanazawa, Kana" for "kana hanazawa"), `1` every query word is a whole word of it,
 * `2` every query word starts one of its words, `3` it merely contains the
 * query, `4` it was found only indirectly. Tiers are purely match-based;
 * {@link relevanceOrderSql} breaks ties by popularity, then `pg_trgm`
 * similarity, then length. Every value is a bound parameter.
 */
import { sql, type SQL } from 'drizzle-orm'
import { CONTAINS_MATCH_TIER, WORD_END, WORD_START } from './constants'
import { searchFoldSql } from './fold-sql'
import { accentTolerantPattern, buildSearchTerms } from './helpers'
import type { RelevanceOrderParts } from './types'

/** Every `pattern` matches the raw text, case-insensitively (`~*`). */
const allMatchSql = (text: SQL, patterns: string[]): SQL =>
  sql.join(
    patterns.map((pattern) => sql`${text} ~* ${pattern}`),
    sql` AND `
  )

/**
 * Match tier (`0`–`3`) of `text` against `query`.
 *
 * @param text - Column or expression holding the text (may be `NULL` → `3`)
 * @param query - Raw search term
 * @returns Integer `CASE` expression
 *
 * @example
 * ```typescript
 * db.select().from(staff).orderBy(textMatchTierSql(sql`${staff.name}`, q))
 * ```
 */
export const textMatchTierSql = (text: SQL, query: string): SQL => {
  const { key, words } = buildSearchTerms(query)

  // Nothing folds to a word (`!!!`): only a case-insensitive equal is exact.
  if (!words.length) {
    return sql`(CASE WHEN lower(${text}) = ${query.trim().toLowerCase()} THEN 0
      ELSE ${CONTAINS_MATCH_TIER} END)`
  }

  // `search_fold()` already joins the words of the text by single spaces.
  const wordKey = searchFoldSql(text)
  const patterns = words.map(accentTolerantPattern)
  const allWhole = allMatchSql(
    text,
    patterns.map((word) => `${WORD_START}${word}${WORD_END}`)
  )
  const allPrefix = allMatchSql(
    text,
    patterns.map((word) => `${WORD_START}${word}`)
  )

  // Hot path: the prefix test runs first on the raw text (accent-tolerant
  // `~*`, no folding); whole words and an equal word key both imply it, so
  // most rows (plain "contains" hits) stop there.
  // Folding costs ~60 us a text, so the rows that need the word key fold it
  // once: `OFFSET 0` stops the planner from inlining it at each use.
  return sql`(CASE
    WHEN ${text} IS NULL OR NOT (${allPrefix})
      THEN ${CONTAINS_MATCH_TIER}
    ELSE (SELECT CASE
      WHEN folded.key = ${key} OR (${allWhole}
        AND cardinality(string_to_array(folded.key, ' ')) = ${words.length})
        THEN 0
      WHEN ${allWhole} THEN 1
      ELSE 2 END
      FROM (SELECT ${wordKey} AS key OFFSET 0) folded) END)`
}

/**
 * `pg_trgm` similarity of the folded `text` to the folded query (`0` for
 * `NULL`).
 *
 * @param text - Column or expression holding the text
 * @param query - Raw search term
 */
export const textSimilaritySql = (text: SQL, query: string): SQL => {
  const { key } = buildSearchTerms(query)
  return sql`similarity(coalesce(${searchFoldSql(text)}, ''), ${key || query.trim().toLowerCase()})`
}

/**
 * ORDER BY fragments of a relevance-ranked search: tier ASC, popularity DESC
 * (`NULLS LAST`), similarity DESC, length ASC, id ASC.
 *
 * @param parts - The row's ranking expressions
 * @returns Fragments for `.orderBy(...)` or a raw `ORDER BY` list
 */
export const relevanceOrderSql = ({
  tier,
  popularity,
  similarity,
  length,
  id,
}: RelevanceOrderParts): SQL[] => [
  sql`${tier} asc`,
  sql`${popularity} desc nulls last`,
  sql`${similarity} desc`,
  sql`${length} asc`,
  sql`${id} asc`,
]
