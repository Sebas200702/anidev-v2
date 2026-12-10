/**
 * Relevance ranking columns of the anime search.
 *
 * @module domains/anime/repositories/anime-list/relevance
 * @remarks
 * An anime matches through its canonical, English or Japanese title or any
 * synonym, so it ranks by the **best** tier across all of them
 * ({@link bestMatchTierSql}) and the best similarity across the title
 * columns ({@link bestSimilaritySql}). The columns are selected under aliases
 * because `SELECT DISTINCT` (genre filter) requires every ORDER BY
 * expression in the select list.
 */
import { anime, animeTitleSynonym } from '@db/schemas/anime'
import {
  RELEVANCE_LENGTH_ALIAS,
  RELEVANCE_RANK_ALIAS,
  RELEVANCE_TIER_ALIAS,
} from '@anime/constants'
import {
  bestMatchTierSql,
  bestSimilaritySql,
  type RelatedTexts,
} from '@lib/db/text-rank'
import { sql, type SQL } from 'drizzle-orm'

const titles = (): SQL[] => [
  sql`${anime.title}`,
  sql`${anime.titleEnglish}`,
  sql`${anime.titleJapanese}`,
]

const synonyms: RelatedTexts = {
  from: sql`${animeTitleSynonym}`,
  text: sql`${animeTitleSynonym.title}`,
  where: sql`${animeTitleSynonym.animeId} = ${anime.malId}`,
}

/** Best (lowest) match tier across every title of the anime. */
export const animeMatchTierSql = (query: string): SQL =>
  bestMatchTierSql(titles(), query, synonyms)

/** Best (highest) trigram similarity across the title columns. */
export const animeSimilaritySql = (query: string): SQL =>
  bestSimilaritySql(titles(), query)

/**
 * Aliased ranking columns for the select list: tier, similarity and the
 * canonical title length; `null` placeholders when not ranking, so the
 * select shape (and its type) never changes.
 *
 * @param query - Search term, or `undefined` when not ranking by relevance
 */
export const relevanceColumns = (query: string | undefined) => ({
  [RELEVANCE_TIER_ALIAS]: (query ? animeMatchTierSql(query) : sql`null`).as(
    RELEVANCE_TIER_ALIAS
  ),
  [RELEVANCE_RANK_ALIAS]: (query ? animeSimilaritySql(query) : sql`null`).as(
    RELEVANCE_RANK_ALIAS
  ),
  [RELEVANCE_LENGTH_ALIAS]: (query
    ? sql`length(${anime.title})`
    : sql`null`
  ).as(RELEVANCE_LENGTH_ALIAS),
})
