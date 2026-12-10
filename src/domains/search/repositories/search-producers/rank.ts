/**
 * Relevance ranking of the producer searches.
 *
 * @module domains/search/repositories/search-producers/rank
 * @remarks Every value is a bound parameter; aliases are fixed identifiers.
 */
import {
  relevanceOrderSql,
  textMatchTierSql,
  textSimilaritySql,
} from '@lib/db/text-rank'
import { containsLike } from '@shared/utils/string'
import { sql, type SQL } from 'drizzle-orm'

const title = sql.raw('t.title')

/**
 * `(SELECT producer_id …)` of the producers with any title containing
 * `query` (GIN `pg_trgm` on `producer_title.title`), to scope the title
 * classification before it runs.
 *
 * @param query - Search term
 */
export const titleHitsSql = (query: string): SQL =>
  sql`(SELECT producer_id FROM producer_title
    WHERE title ILIKE ${containsLike(query)})`

/**
 * `producer_id, match_tier, match_similarity` of every producer with a
 * title (of the `titles` relation, aliased `t`) containing `query`: the
 * best tier and similarity across its matching titles.
 *
 * @param titles - A relation (CTE name) with `producer_id, title`
 * @param query - Search term
 */
export const rankedTitlesSql = (titles: SQL, query: string): SQL => sql`
  SELECT t.producer_id,
    min(${textMatchTierSql(title, query)}) AS match_tier,
    max(${textSimilaritySql(title, query)}) AS match_similarity
  FROM ${titles} t
  WHERE t.title ILIKE ${containsLike(query)}
  GROUP BY t.producer_id`

/**
 * `ORDER BY` list of a producer search page: closest title first (`rk`),
 * then most works (`w`), similarity, shortest name (`n`), id (`p`).
 */
export const producerRelevanceOrderSql = (): SQL =>
  sql.join(
    relevanceOrderSql({
      tier: sql.raw('rk.match_tier'),
      popularity: sql.raw('w.works'),
      similarity: sql.raw('rk.match_similarity'),
      length: sql.raw('length(n.title)'),
      id: sql.raw('p.mal_id'),
    }),
    sql`, `
  )
