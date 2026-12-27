/**
 * The one definition of a manga's reader group (Shounen, Josei, …), in two
 * shapes: every pair, or a per-work test.
 *
 * @module domains/manga/repositories/shared/demographic-links
 */
import { manga } from '@db/schemas/manga'
import { sql, type SQL } from 'drizzle-orm'

/**
 * `(manga_id, name)` pairs of the reader groups: a work belongs to a group
 * when `manga_demographic` OR `manga_genre` carries its name (the catalog
 * stores most of them as genres).
 *
 * @param matches - Condition on the group name, applied inside each branch so
 *   both keep their index
 * @remarks Matched by name, never by id: genre ids differ from demographic ids
 *   and a name can have two genre rows. `UNION` yields each pair once.
 *   Use it to read many works by group (facets, landing); to filter a `manga`
 *   query use {@link mangaInDemographicSql}. Keep both rules identical.
 *
 * @example
 * ```ts
 * mangaDemographicLinksSql((name) => sql`${name} = ${'Josei'}`)
 * ```
 */
export const mangaDemographicLinksSql = (matches: (name: SQL) => SQL): SQL =>
  sql`SELECT md.manga_id, d.name
      FROM manga_demographic md
      JOIN demographic d ON d.mal_id = md.demographic_id
      WHERE ${matches(sql`d.name`)}
    UNION
    SELECT mg.manga_id, g.name
      FROM manga_genre mg
      JOIN genre g ON g.mal_id = mg.genre_id
      WHERE ${matches(sql`g.name`)}
        AND g.name IN (SELECT name FROM demographic)`

/**
 * Whether the `manga` row of the outer query belongs to a reader group: the
 * same rule as {@link mangaDemographicLinksSql}, correlated to one work.
 *
 * @param matches - Condition on the group name, applied inside each branch
 * @remarks Use it in the `WHERE` of a query over `manga`: it probes only the
 *   works being read, where the pair list is built whole. Already wrapped in
 *   parentheses; `manga.mal_id` is table-qualified by drizzle.
 *
 * @example
 * ```ts
 * db.select().from(manga).where(mangaInDemographicSql((name) => sql`${name} = ${'Josei'}`))
 * ```
 */
export const mangaInDemographicSql = (matches: (name: SQL) => SQL): SQL =>
  sql`(EXISTS (
      SELECT 1 FROM manga_demographic md
      JOIN demographic d ON d.mal_id = md.demographic_id
      WHERE md.manga_id = ${manga.malId} AND ${matches(sql`d.name`)}
    ) OR EXISTS (
      SELECT 1 FROM manga_genre mg
      JOIN genre g ON g.mal_id = mg.genre_id
      WHERE mg.manga_id = ${manga.malId} AND ${matches(sql`g.name`)}
        AND g.name IN (SELECT name FROM demographic)
    ))`
