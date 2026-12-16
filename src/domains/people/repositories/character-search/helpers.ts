/**
 * Name matching and match tiers of the character search.
 *
 * @module domains/people/repositories/character-search/helpers
 * @remarks
 * MAL stores names as "Family, Given" ("Roronoa, Zoro"), so the query is
 * split into folded words and a name matches when its folded form
 * (`search_fold()`: accents, case, punctuation) holds every word, in any
 * order. Each word is its own `LIKE`, which the `pg_trgm` index on
 * `search_fold(character.name)` still serves. Results are ordered by how closely the name
 * reads like the query ({@link characterMatchTierSql}), never by a raw
 * substring hit.
 */
import { CHARACTER_SEARCH_MAX_TOKENS } from '@people/constants'
import { character } from '@db/schemas/character'
import {
  foldSearchText,
  searchContainsSql,
  searchFoldSql,
} from '@lib/db/text-rank'
import { containsLike, escapeLike } from '@shared/utils/string'
import { and, ilike, or, sql, type SQL } from 'drizzle-orm'

/** Folded, de-duplicated words of the query (`foldSearchText`). */
export const splitNameTokens = (query: string): string[] =>
  [...new Set(foldSearchText(query).split(' ').filter(Boolean))].slice(
    0,
    CHARACTER_SEARCH_MAX_TOKENS
  )

/** Every word in the name (any order), or the whole query in the kanji name. */
export const characterNameMatchSql = (query: string): SQL => {
  const words = splitNameTokens(query).map((word) =>
    searchContainsSql(character.name, word)
  )
  const kanji = ilike(character.nameKanji, containsLike(query))
  return (words.length ? or(and(...words), kanji) : kanji) ?? sql`FALSE`
}

/** Every word of the query is shorter than three letters ("na", "lu"). */
export const isShortQuery = (query: string) =>
  splitNameTokens(query).every((word) => word.length < 3)

const escapeRegex = (value: string) =>
  value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)

/** Every query word starts a word of the folded name (regex). */
export const characterWordStartSql = (query: string): SQL => {
  const words = splitNameTokens(query).map((word) => {
    const pattern = `(^| )${escapeRegex(word)}`
    return sql`${searchFoldSql(character.name)} ~ ${pattern}`
  })
  return words.length ? sql.join(words, sql` AND `) : sql`FALSE`
}

/** Words of the folded name (`search_fold()` joins them by one space). */
const nameWordsSql = sql`string_to_array(${searchFoldSql(character.name)}, ' ')`

const tokenArraySql = (tokens: string[]) => {
  const items = sql.join(
    tokens.map((token) => sql`${token}`),
    sql`, `
  )
  return sql`ARRAY[${items}]::text[]`
}

/** Every query word starts some word of the name. */
const everyWordPrefixSql = (tokens: string[]) =>
  sql.join(
    tokens.map((token) => {
      const prefix = `${escapeLike(token)}%`
      return sql`EXISTS (SELECT 1 FROM unnest(${nameWordsSql}) AS w(word)
          WHERE w.word LIKE ${prefix})`
    }),
    sql` AND `
  )

/**
 * How closely the name reads like the query, lower is closer:
 * `0` same words (any order) · `1` every query word is a whole name word ·
 * `2` every query word starts a name word · `3` the name merely contains
 * them (or the kanji name matched) · `4` found only through a title.
 */
export const characterMatchTierSql = (query: string): SQL => {
  const tokens = splitNameTokens(query)
  if (!tokens.length) return sql`4`
  const queryWords = tokenArraySql(tokens)
  return sql`CASE
    WHEN ${nameWordsSql} @> ${queryWords} AND ${queryWords} @> ${nameWordsSql} THEN 0
    WHEN ${nameWordsSql} @> ${queryWords} THEN 1
    WHEN ${everyWordPrefixSql(tokens)} THEN 2
    WHEN ${characterNameMatchSql(query)} THEN 3
    ELSE 4 END`
}
