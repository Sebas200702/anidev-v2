/**
 * Building blocks of the character search: cast lookups and work scores.
 *
 * @module domains/people/repositories/character-search/ranking
 * @remarks
 * Titles are matched on the main and English title only: foreign alternate
 * titles ("Detective Conan: La mappa del mistero") pulled whole unrelated
 * casts into name searches.
 *
 * `character.favorites` is almost always empty, so the tie-break inside a
 * match tier comes from works: main roles first, then the work's `members`.
 * A name hit is scored by its best-known non-adult work; a title hit by the
 * work that matched, so a generic name ("Butler", "Old man") is not lifted
 * by some other famous show.
 */
import { alias, safeAnimeSql, safeMangaSql } from '@people/repositories/shared'
import { foldedEqualsSql, searchContainsSql } from '@lib/db/text-rank'
import { escapeLike } from '@shared/utils/string'
import { sql, type SQL } from 'drizzle-orm'

/** A predicate over a work alias: `a` (anime) or `m` (manga). */
export type WorkPredicate = (table: 'a' | 'm') => SQL

/** Main and English title columns of the work alias `table`. */
const titlesOf = (table: 'a' | 'm') => [
  sql.raw(`${table}.title`),
  sql.raw(`${table}.title_english`),
]

/** Main or English title contains the query (folded on both sides). */
export const titleContains =
  (query: string): WorkPredicate =>
  (table) => {
    const [title, english] = titlesOf(table)
    return sql`(${searchContainsSql(title, query)}
      OR ${searchContainsSql(english, query)})`
  }

/**
 * Main or English title *is* the query once both are folded (accents, case,
 * punctuation); a query that folds to nothing compares case-insensitively.
 */
export const titleIs =
  (query: string): WorkPredicate =>
  (table) => {
    const [title, english] = titlesOf(table)
    const raw = escapeLike(query.trim())
    const equals = (column: SQL) =>
      foldedEqualsSql(column, query) ?? sql`${column} ILIKE ${raw}`
    return sql`(${equals(title)} OR ${equals(english)})`
  }

/**
 * {@link titleContains} as a list of work ids, found once through the title
 * indexes. Scoring a cast reads each work many times, and folding its titles
 * on every read cost most of the name search.
 */
export const titleContainsIds =
  (query: string): WorkPredicate =>
  (table) => {
    const work = sql.raw(table === 'a' ? 'anime' : 'manga')
    return sql`${sql.raw(table)}.mal_id = ANY(ARRAY(SELECT ${sql.raw(table)}.mal_id
      FROM ${work} ${sql.raw(table)} WHERE ${titleContains(query)(table)}))`
  }

/** Any work: used to score a name hit by its best-known work. */
export const anyWork: WorkPredicate = () => sql`TRUE`

/** Character ids of the non-adult anime and manga that satisfy `matches`. */
export const castIdsSql = (matches: WorkPredicate): SQL => sql`
  SELECT ac.character_id AS id
  FROM anime_character ac JOIN anime a ON a.mal_id = ac.anime_id
  WHERE ${matches('a')} AND ${safeAnimeSql(alias('a'))}
  UNION
  SELECT mc.character_id
  FROM manga_character mc JOIN manga m ON m.mal_id = mc.manga_id
  WHERE ${matches('m')} AND ${safeMangaSql(alias('m'))}`

/**
 * `id, members, main` for the characters in `ids`, over their non-adult
 * works that satisfy `matches`.
 */
export const workScoresSql = (ids: SQL, matches: WorkPredicate): SQL => sql`
  SELECT id, max(members) AS members, bool_or(main) AS main FROM (
    SELECT ac.character_id AS id, a.members, lower(ac.role) = 'main' AS main
    FROM anime_character ac JOIN anime a ON a.mal_id = ac.anime_id
    WHERE ac.character_id IN (${ids}) AND ${matches('a')}
      AND ${safeAnimeSql(alias('a'))}
    UNION ALL
    SELECT mc.character_id, m.members, lower(mc.role) = 'main'
    FROM manga_character mc JOIN manga m ON m.mal_id = mc.manga_id
    WHERE mc.character_id IN (${ids}) AND ${matches('m')}
      AND ${safeMangaSql(alias('m'))}
  ) scored GROUP BY id`
