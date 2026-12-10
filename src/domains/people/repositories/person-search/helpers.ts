/**
 * Name matching and ranking of the person (staff) search.
 *
 * @module domains/people/repositories/person-search/helpers
 * @remarks
 * MAL stores names as "Family, Given" ("Hanazawa, Kana"), so a plain
 * `ILIKE '%kana hanazawa%'` never hits. The query is split into words and a
 * name matches when it contains every word, in any order; each word is its
 * own `ILIKE`, which the `pg_trgm` index on `staff.name` still serves.
 */
import { staff } from '@db/schemas/staff'
import { characterVoiceActor } from '@db/schemas/character-relations'
import { animeStaff } from '@db/schemas/anime-entity-relations'
import {
  SEARCH_MAX_WORDS,
  relevanceOrderSql,
  textMatchTierSql,
  textSimilaritySql,
} from '@lib/db/text-rank'
import { containsLike } from '@shared/utils/string'
import { and, eq, ilike, sql, type SQL } from 'drizzle-orm'

/** Lower-cased, de-duplicated words of the query (commas are separators). */
const nameWords = (query: string): string[] =>
  [
    ...new Set(
      query
        .toLowerCase()
        .split(/[\s,]+/)
        .filter(Boolean)
    ),
  ].slice(0, SEARCH_MAX_WORDS)

/**
 * Names containing every word of `query`, in any order.
 *
 * @param query - Raw search term (`LIKE` wildcards are escaped)
 */
export const personNameMatchSql = (query: string): SQL => {
  const words = nameWords(query)
  if (!words.length) return ilike(staff.name, containsLike(query.trim()))
  return (
    and(...words.map((word) => ilike(staff.name, containsLike(word)))) ??
    sql`FALSE`
  )
}

/**
 * Credits of the person (voice roles + anime staff roles), the popularity
 * proxy: `staff.favorites` is not populated by the catalog.
 */
const personCreditsSql = (): SQL =>
  sql`((SELECT count(*) FROM ${characterVoiceActor}
      WHERE ${eq(characterVoiceActor.staffId, staff.malId)})
    + (SELECT count(*) FROM ${animeStaff}
      WHERE ${eq(animeStaff.staffId, staff.malId)}))`

/**
 * ORDER BY of the person search: closest name first (same words in any
 * order is an exact match), then most credited, most similar, shortest.
 *
 * @param query - Raw search term
 */
export const personSearchOrderSql = (query: string): SQL[] => {
  const name = sql`${staff.name}`
  return relevanceOrderSql({
    tier: textMatchTierSql(name, query),
    popularity: personCreditsSql(),
    similarity: textSimilaritySql(name, query),
    length: sql`length(${staff.name})`,
    id: sql`${staff.malId}`,
  })
}
