/**
 * The images of an artist as a column of a list query.
 *
 * @module domains/media/repositories/artist-media/sql
 */
import { artistMedia } from '@db/schemas/artist-media'
import type { MediaAsset } from '@media/types/media-types'
import { type SQL, type SQLWrapper, sql } from 'drizzle-orm'

/**
 * @param artistId - Expression of the `artist.id` of the row
 * @returns Its posters as {@link MediaAsset} JSON, preferred first; `[]`
 * without any. Read it with `toArtistImageUrl`.
 */
export const artistMediaSql = (artistId: SQLWrapper): SQL<MediaAsset[]> =>
  sql<MediaAsset[]>`COALESCE((SELECT json_agg(json_build_object(
      'id', am.id, 'mediaType', am.media_type, 'src', am.src, 'size', am.size,
      'duplicateOf', am.duplicate_of) ORDER BY am.priority, am.id)
    FROM ${artistMedia} am
    WHERE am.artist_id = ${artistId} AND am.media_type = 'poster'), '[]')`
