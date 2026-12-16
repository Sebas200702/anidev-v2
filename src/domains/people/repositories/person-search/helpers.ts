/**
 * Name matching and ranking of the person (staff) search.
 *
 * @module domains/people/repositories/person-search/helpers
 * @remarks
 * MAL stores names as "Family, Given" ("Hanazawa, Kana"), so a plain
 * `ILIKE '%kana hanazawa%'` never hits. The query is split into folded words
 * and a name matches when its folded form (`search_fold()`) contains every
 * word, in any order; each word is its own `LIKE`, which the `pg_trgm` index
 * on `search_fold(staff.name)` still serves.
 */
import { staff } from '@db/schemas/staff'
import { characterVoiceActor } from '@db/schemas/character-relations'
import { animeStaff } from '@db/schemas/anime-entity-relations'
import {
  relevanceOrderSql,
  searchContainsSql,
  splitSearchWords,
  textMatchTierSql,
  textSimilaritySql,
} from '@lib/db/text-rank'
import { and, eq, sql, type SQL } from 'drizzle-orm'

/**
 * Names containing every word of `query`, in any order, accent-, case- and
 * punctuation-insensitive.
 *
 * @param query - Raw search term (`LIKE` wildcards are escaped)
 */
export const personNameMatchSql = (query: string): SQL => {
  const words = splitSearchWords(query)
  if (!words.length) return searchContainsSql(staff.name, query)
  return (
    and(...words.map((word) => searchContainsSql(staff.name, word))) ??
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
