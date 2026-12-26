/**
 * The one definition of a manga's reader group (Shounen, Josei, …).
 *
 * @module domains/manga/repositories/shared/demographic-links
 */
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
