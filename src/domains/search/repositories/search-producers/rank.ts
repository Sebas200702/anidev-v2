/**
 * Relevance ranking of the producer searches.
 *
 * @module domains/search/repositories/search-producers/rank
 * @remarks Every value is a bound parameter; aliases are fixed identifiers.
 */
import {
  relevanceOrderSql,
  searchContainsSql,
  textMatchTierSql,
  textSimilaritySql,
} from '@lib/db/text-rank'
import { sql, type SQL } from 'drizzle-orm'

const title = sql.raw('t.title')

/**
 * `(SELECT producer_id …)` of the producers with any title containing
 * `query`, folded on both sides (GIN `pg_trgm` on
 * `search_fold(producer_title.title)`), to scope the title classification
 * before it runs.
 *
 * @param query - Search term
 */
export const titleHitsSql = (query: string): SQL =>
  sql`(SELECT producer_id FROM producer_title
    WHERE ${searchContainsSql(sql.raw('title'), query)})`

/**
 * `producer_id, match_tier, match_similarity` of every producer with a
 * title (of the `titles` relation, aliased `t`) containing `query`: the
 * best tier and similarity across its matching titles.
 *
 * @param titles - A relation (CTE name) with `producer_id, title`
 * @param query - Search term
 */
/**
 * Ids with a title hit, plus magazines renamed away from all their titles whose
 * own name matches.
 *
 * @remarks Folding every magazine name costs ~50 ms and the planner does not see
 * it, so `OFFSET 0` keeps the fold to the renamed ones.
 */
export const magazineHitsSql = (query: string): SQL =>
  sql`SELECT producer_id FROM producer_title
    WHERE ${searchContainsSql(sql.raw('title'), query)}
    UNION SELECT mal_id FROM (SELECT mg.mal_id, mg.name FROM magazine mg
      WHERE NOT EXISTS (SELECT 1 FROM producer_title own
        WHERE own.producer_id = mg.mal_id AND own.title = mg.name)
      OFFSET 0) renamed
    WHERE ${searchContainsSql(sql.raw('name'), query)}`

export const rankedTitlesSql = (titles: SQL, query: string): SQL => sql`
  SELECT t.producer_id,
    min(${textMatchTierSql(title, query)}) AS match_tier,
    max(${textSimilaritySql(title, query)}) AS match_similarity
  FROM ${titles} t
  WHERE ${searchContainsSql(title, query)}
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
