/**
 * SQL builders that rank search results by how closely they match the query.
 *
 * @module lib/db/text-rank/util
 * @remarks
 * A result's **tier** says how it matches: `0` its text *is* the query
 * (case/accent-insensitive, or the same words in any order — "Hanazawa,
 * Kana" for "kana hanazawa"), `1` every query word is a whole word of it,
 * `2` every query word starts one of its words, `3` it merely contains the
 * query, `4` it was found only indirectly. Tiers are purely match-based;
 * {@link relevanceOrderSql} breaks ties by popularity, then `pg_trgm`
 * similarity, then length. Every value is a bound parameter.
 */
import { sql, type SQL } from 'drizzle-orm'
import {
  ACCENTED_CHARACTERS,
  CONTAINS_MATCH_TIER,
  UNACCENTED_CHARACTERS,
  WORD_END,
  WORD_SEPARATOR_PATTERN,
  WORD_START,
} from './constants'
import { accentTolerantPattern, buildSearchTerms } from './helpers'
import type { RelevanceOrderParts } from './types'

/** `text` lower-cased with its common diacritics folded. */
export const normalizedTextSql = (text: SQL): SQL =>
  sql`translate(lower(${text}), ${ACCENTED_CHARACTERS}, ${UNACCENTED_CHARACTERS})`

/** Words of a normalized text joined by one space. */
const wordKeySql = (normalized: SQL): SQL =>
  sql`btrim(regexp_replace(${normalized}, ${WORD_SEPARATOR_PATTERN}, ' ', 'g'))`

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
  const { text: folded, key, words } = buildSearchTerms(query)
  const normalized = normalizedTextSql(text)

  if (!words.length) {
    return sql`(CASE WHEN ${normalized} = ${folded} THEN 0
      ELSE ${CONTAINS_MATCH_TIER} END)`
  }

  const wordKey = wordKeySql(normalized)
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
  // `~*`, no `translate()`); whole words and an equal word key both imply
  // it, so most rows (plain "contains" hits) stop there.
  return sql`(CASE
    WHEN ${text} IS NULL OR NOT (${allPrefix})
      THEN ${CONTAINS_MATCH_TIER}
    WHEN ${wordKey} = ${key} OR (${allWhole}
      AND cardinality(regexp_split_to_array(${wordKey}, ' ')) = ${words.length})
      THEN 0
    WHEN ${allWhole} THEN 1
    ELSE 2 END)`
}

/**
 * `pg_trgm` similarity of `text` to the normalized query (`0` for `NULL`).
 *
 * @param text - Column or expression holding the text
 * @param query - Raw search term
 */
export const textSimilaritySql = (text: SQL, query: string): SQL =>
  sql`similarity(coalesce(${text}, ''), ${buildSearchTerms(query).text})`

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
