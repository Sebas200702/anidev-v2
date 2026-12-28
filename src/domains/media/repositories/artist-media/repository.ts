/**
 * Database access for the images of music artists (`artist_media`).
 *
 * @module domains/media/repositories/artist-media/repository
 */
import { db } from '@db/client'
import { artistMedia } from '@db/schemas/artist-media'
import { wrapDb } from '@shared/errors/db-errors'
import { and, asc, eq } from 'drizzle-orm'
import type { MediaAsset } from '@media/types/media-types'
import type { GetArtistMediaByTypeParams } from './types'

const columns = {
  id: artistMedia.id,
  mediaType: artistMedia.mediaType,
  src: artistMedia.src,
  size: artistMedia.size,
  duplicateOf: artistMedia.duplicateOf,
}

/** `columns` and the attribution the gallery and the hero show. */
const creditedColumns = {
  ...columns,
  license: artistMedia.license,
  licenseUrl: artistMedia.licenseUrl,
  author: artistMedia.author,
  filePageUrl: artistMedia.filePageUrl,
}

/** Reads the images of music artists, keyed by `artist.id`. */
export const artistMediaRepository = {
  /**
   * Loads the assets of one media type, ordered by id (the `/media` order).
   *
   * @throws {InfraError} When the database query fails
   */
  async getMediaByEntityAndType({
    artistId,
    mediaType,
  }: GetArtistMediaByTypeParams): Promise<MediaAsset[]> {
    return wrapDb(
      '[GET_MEDIA_BY_ARTIST_ID_AND_TYPE]',
      { artistId, mediaType },
      async () => {
        return await db
          .select(columns)
          .from(artistMedia)
          .where(
            and(
              eq(artistMedia.artistId, artistId),
              eq(artistMedia.mediaType, mediaType)
            )
          )
          .orderBy(asc(artistMedia.id))
      }
    )
  },

  /**
   * Loads every asset of one artist, preferred first (`priority`, `id`).
   *
   * @throws {InfraError} When the database query fails
   */
  async getMediaByArtistId(artistId: number): Promise<MediaAsset[]> {
    return wrapDb('[GET_MEDIA_BY_ARTIST_ID]', { artistId }, async () => {
      return await db
        .select(creditedColumns)
        .from(artistMedia)
        .where(eq(artistMedia.artistId, artistId))
        .orderBy(asc(artistMedia.priority), asc(artistMedia.id))
    })
  },
}
