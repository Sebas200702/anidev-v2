/**
 * The names of merged duplicates, which answer for the artist they point to.
 *
 * @module domains/music/repositories/artist-search/merged-names
 * @remarks Every read goes through the partial `artist_merged_into_idx`, so it
 * only visits merged rows. The id list is an `ARRAY` (evaluated once), which
 * keeps the name condition of the kept rows on its trigram index.
 */
import { artist } from '@db/schemas/artist'
import { searchContainsSql, textMatchTierSql } from '@lib/db/text-rank'
import { type SQL, sql } from 'drizzle-orm'

const NAME = sql.raw('hidden.name')
const NATIVE = sql.raw('hidden.name_native')

/** Artists one of whose merged rows has a name holding `term`. */
export const mergedNameMatchSql = (term: string): SQL => sql`
  ${artist.id} = ANY(ARRAY(
    SELECT hidden.merged_into FROM artist hidden
    WHERE hidden.merged_into IS NOT NULL
      AND (${searchContainsSql(NAME, term)}
        OR ${searchContainsSql(NATIVE, term)})))`

/** Best match tier among the merged names of the artist of the row. */
export const mergedTierSql = (term: string): SQL => sql`
  (SELECT min(LEAST(${textMatchTierSql(NAME, term)},
      ${textMatchTierSql(NATIVE, term)}))
    FROM artist hidden
    WHERE hidden.merged_into IS NOT NULL
      AND hidden.merged_into = ${artist.id})`
