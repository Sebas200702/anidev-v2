/**
 * SQL helpers for title resolution in the image-search matcher repository.
 *
 * @module domains/search/repositories/image-search/helpers
 */
import { anime, animeTitleSynonym } from '@db/schemas/anime'
import { type SQL, sql } from 'drizzle-orm'

/** Maximum candidate titles considered per lookup (keeps the query bounded). */
export const MAX_TITLES = 8

/** Minimum `pg_trgm` similarity for a fuzzy title match. */
export const MIN_SIMILARITY = 0.35

/** Shortest title worth a fuzzy lookup. */
const MIN_FUZZY_LENGTH = 2

/**
 * Trims, drops blanks, dedupes (preserving order) and caps candidate titles.
 */
export const normalizeTitles = (titles: string[]): string[] =>
  [...new Set(titles.map((t) => t.trim()).filter((t) => t.length > 0))].slice(
    0,
    MAX_TITLES
  )

/** Keeps only titles long enough for trigram matching. */
export const fuzzyTitles = (titles: string[]): string[] =>
  titles.filter((t) => t.length >= MIN_FUZZY_LENGTH)

/** Builds a comma-separated list of bound SQL string literals. */
export const sqlStringList = (values: string[]) =>
  sql.join(
    values.map((value) => sql`${value}`),
    sql`, `
  )

/**
 * Builds the best `pg_trgm` similarity of an anime against any candidate
 * title, across its title columns and synonyms (`NULL` when none comparable).
 *
 * @param titles - Non-empty candidate titles
 */
export const bestSimilarity = (titles: string[]): SQL<number | null> => {
  const list = sql`ARRAY[${sqlStringList(titles)}]::text[]`
  return sql<number | null>`GREATEST(
    (SELECT max(similarity(c, t)) FROM unnest(${list}) AS t,
      unnest(ARRAY[${anime.title}, ${anime.titleEnglish}, ${anime.titleJapanese}]) AS c),
    (SELECT max(similarity(s.title, t)) FROM ${animeTitleSynonym} s,
      unnest(${list}) AS t WHERE s.anime_id = ${anime.malId})
  )`
}

/**
 * Builds an index-usable `pg_trgm` prefilter (`%` operator, so the GIN trigram
 * indexes apply) matching any title column or synonym against any candidate.
 * The default `pg_trgm.similarity_threshold` (0.3) is below
 * {@link MIN_SIMILARITY}, so it loses no recall.
 *
 * @param titles - Non-empty candidate titles
 */
export const trigramPrefilter = (titles: string[]): SQL => {
  const columns = ['title', 'title_english', 'title_japanese']
  const direct = titles.flatMap((t) =>
    columns.map((c) => sql`${sql.raw(c)} % ${t}`)
  )
  const synonyms = titles.map((t) => sql`title % ${t}`)
  return sql`${anime.malId} IN (SELECT mal_id FROM ${anime} WHERE ${sql.join(direct, sql` OR `)} UNION SELECT anime_id FROM ${animeTitleSynonym} WHERE ${sql.join(synonyms, sql` OR `)})`
}
