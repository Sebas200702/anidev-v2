/**
 * Best match across several texts of one row (title, English title,
 * synonyms…).
 *
 * @module lib/db/text-rank/best
 */
import { sql, type SQL } from 'drizzle-orm'
import type { RelatedTexts } from './types'
import { textMatchTierSql, textSimilaritySql } from './util'

/** Aggregate over the related texts of the current outer row. */
const overRelated = ({ from, where }: RelatedTexts, aggregate: SQL): SQL =>
  sql`(SELECT ${aggregate} FROM ${from} WHERE ${where})`

/**
 * Lowest (closest) match tier across `texts` and the `related` ones.
 *
 * @param texts - Columns of the row itself (`NULL`s rank `3`)
 * @param query - Raw search term
 * @param related - Optional texts kept in a related table
 */
export const bestMatchTierSql = (
  texts: SQL[],
  query: string,
  related?: RelatedTexts
): SQL => {
  const tiers = texts.map((text) => textMatchTierSql(text, query))
  if (related) {
    const relatedTier = sql`min(${textMatchTierSql(related.text, query)})`
    tiers.push(overRelated(related, relatedTier))
  }
  const comma = sql`, `
  return sql`LEAST(${sql.join(tiers, comma)})`
}

/**
 * Highest `pg_trgm` similarity across `texts`.
 *
 * @remarks Related texts (synonyms) only take part in the tier: similarity
 * is the third sort key, after the tier and popularity, and scoring every
 * synonym measured ~3x the cost of the whole tier.
 *
 * @param texts - Columns of the row itself
 * @param query - Raw search term
 */
export const bestSimilaritySql = (texts: SQL[], query: string): SQL =>
  sql`GREATEST(${sql.join(
    texts.map((text) => textSimilaritySql(text, query)),
    sql`, `
  )})`
