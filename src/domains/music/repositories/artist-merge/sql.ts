/**
 * Where a merged artist row points.
 *
 * @module domains/music/repositories/artist-merge/sql
 * @remarks One hop only: a target that is itself merged is ignored, so a chain
 * or a cycle stays where it is and no two pages can redirect in turn.
 */
import { type SQL, sql } from 'drizzle-orm'

/** The kept artist of a merged row; no row for any other id. */
export const keptArtistSql = (id: number): SQL => sql`
  SELECT kept.id FROM artist src
  JOIN artist kept ON kept.id = src.merged_into AND kept.merged_into IS NULL
  WHERE src.id = ${id}`

/** The id that answers for `id`: the kept artist's, else its own. */
export const previewArtistIdSql = (id: number): SQL =>
  sql`COALESCE((${keptArtistSql(id)}), ${id})`
