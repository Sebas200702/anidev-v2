/**
 * SQL of one character search page and of its total.
 *
 * @module domains/people/repositories/character-search/page-sql
 * @remarks
 * Scoring every candidate was the cost: "nar" has ~2.4k name hits plus ~9k
 * characters from titles that contain it, yet a page shows five. So the
 * match tier is computed first (name only, cheap), the page window picks the
 * deepest tier it reaches (`cut`), and only candidates up to that tier are
 * scored. Casts of titles that merely *contain* the query (last tier) are
 * only looked up when the window gets that far.
 */
import { character } from '@db/schemas/character'
import { safeCharacterSql } from '@people/repositories/shared/safe-character'
import { PROVISIONAL_NAME_PATTERN } from '@people/repositories/shared/sql'
import type { CharacterSearchFilters } from '@people/types'
import { sql, type SQL } from 'drizzle-orm'
import { characterFiltersSql } from './filters'
import {
  characterMatchTierSql,
  characterNameMatchSql,
  characterWordStartSql,
  isShortQuery,
} from './helpers'
import {
  anyWork,
  castIdsSql,
  titleContains,
  titleIs,
  workScoresSql,
} from './ranking'

/** Tier of the cast of a title that *is* the query: after whole words. */
const EXACT_TITLE_TIER = sql`1.5`
/** Tier of the cast of titles that only contain the query. */
const TITLE_CAST_TIER = sql`4`

const listableSql = sql`${character.name} NOT LIKE ${PROVISIONAL_NAME_PATTERN}
  AND ${safeCharacterSql()}`

const noIdsSql = sql`SELECT NULL::int AS id WHERE FALSE`

type Filters = Pick<CharacterSearchFilters, 'role' | 'language'>

/** Name hits that pass the provisional-name and adult floors. */
const nameHitsSql = (query: string, tier: SQL): SQL => {
  // 1–2 letter words match half the table: keep them to word starts.
  const matches = isShortQuery(query)
    ? characterWordStartSql(query)
    : characterNameMatchSql(query)
  return sql`SELECT ${character.malId} AS id ${tier}
    FROM ${character} WHERE ${matches} AND ${listableSql}`
}

/** Casts reached through titles; none for 1–2 letter queries. */
const titleCastSql = (query: string, matches: typeof titleIs) =>
  isShortQuery(query) ? noIdsSql : castIdsSql(matches(query))

/**
 * `WITH …` exposing `candidates(id, tier)` and the `best` / `matched` work
 * scores, sized for a page window ending at row `window`. `filters` narrow
 * the candidates before the window picks its tier, so a filtered page is
 * never cut short.
 */
export const characterPageCteSql = (
  query: string,
  window: number,
  filters: Filters = {}
): SQL =>
  sql`WITH name_hits AS (${nameHitsSql(
    query,
    sql`, ${characterMatchTierSql(query)} AS tier`
  )}),
    exact_cast AS (${titleCastSql(query, titleIs)}),
    base AS (
      SELECT id, min(tier) AS tier FROM (
        SELECT id, tier FROM name_hits
        UNION ALL SELECT id, ${EXACT_TITLE_TIER} FROM exact_cast
      ) tiers WHERE ${characterFiltersSql(sql`id`, filters)} GROUP BY id
    ),
    cut AS (SELECT COALESCE((
      SELECT tier FROM (
        SELECT tier, sum(count(*)) OVER (ORDER BY tier) AS reached
        FROM base GROUP BY tier
      ) counts WHERE reached >= ${window} ORDER BY tier LIMIT 1
    ), ${TITLE_CAST_TIER}) AS tier),
    title_cast AS (
      SELECT id FROM (${titleCastSql(query, titleContains)}) cast_ids
      WHERE (SELECT tier FROM cut) = ${TITLE_CAST_TIER}
        AND id NOT IN (SELECT id FROM base)
        AND ${characterFiltersSql(sql`id`, filters)}
    ),
    candidates AS (
      SELECT id, tier FROM base WHERE tier <= (SELECT tier FROM cut)
      UNION ALL SELECT id, ${TITLE_CAST_TIER} FROM title_cast
    ),
    best AS (${workScoresSql(
      sql`SELECT id FROM candidates
        WHERE tier <> ${EXACT_TITLE_TIER} AND tier < ${TITLE_CAST_TIER}`,
      anyWork
    )}),
    matched AS (${workScoresSql(
      sql`SELECT id FROM candidates
        WHERE tier = ${EXACT_TITLE_TIER} OR tier = ${TITLE_CAST_TIER}`,
      titleContains(query)
    )})`

/** Floors for rows that came only through a title (name hits are floored). */
export const castFloorSql = sql`((candidates.tier < ${TITLE_CAST_TIER}
    AND candidates.tier <> ${EXACT_TITLE_TIER}) OR (${listableSql}))`

/** Name hits plus every title cast, de-duplicated, floored and filtered. */
export const characterCountSql = (
  query: string,
  filters: Filters = {}
): SQL => {
  const titleCast = isShortQuery(query)
    ? sql``
    : sql`UNION SELECT ${character.malId} FROM ${character}
        JOIN (${castIdsSql(titleContains(query))}) cast_ids
          ON cast_ids.id = ${character.malId}
        WHERE ${listableSql}`
  return sql`SELECT count(*)::int AS total FROM (
    ${nameHitsSql(query, sql``)} ${titleCast}
  ) hits WHERE ${characterFiltersSql(sql`hits.id`, filters)}`
}
