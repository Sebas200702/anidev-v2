/**
 * Names of the staff row an artist links to, read in the artist's own query.
 *
 * @module domains/music/repositories/staff-names/sql
 */
import { staff, staffAlternativeName } from '@db/schemas/staff'
import type { PersonNames } from '@music/utils/same-person'
import { type SQL, type SQLWrapper, sql } from 'drizzle-orm'

/**
 * @param malId - `artist.mal_id` of the outer row
 * @returns A {@link PersonNames} object, or `null` without a staff row
 */
export const staffNamesSql = (malId: SQLWrapper): SQL<PersonNames | null> =>
  sql<PersonNames | null>`(SELECT json_build_object(
      'name', s.name, 'givenName', s.given_name, 'familyName', s.family_name,
      'aliases', COALESCE((SELECT json_agg(n.name) FROM ${staffAlternativeName} n
        WHERE n.staff_id = s.mal_id), '[]'::json))
    FROM ${staff} s WHERE s.mal_id = ${malId})`
