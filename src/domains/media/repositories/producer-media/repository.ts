/**
 * Data access for producer logos.
 *
 * @module domains/media/repositories/producer-media
 * @remarks Database access for producer (studio and magazine) logos stored
 * in the `producer_media` table.
 */
import { db } from '@db/client'
import { producerMedia } from '@db/schemas/producer-media'
import { dbError } from '@shared/errors/db-errors'
import { and, asc, eq } from 'drizzle-orm'
import type { MediaAsset } from '@media/types/media-types'
import type { GetProducerMediaByTypeParams } from './types'

/**
 * Reads producer (studio / magazine) logos from `producer_media`.
 *
 * @remarks Every query wraps failures with {@link dbError}.
 * @see {@link module:domains/media/mappers/media-url} for the public URLs
 */
export const producerMediaRepository = {
  /**
   * Media of one producer and type, preferred variant first (`priority`).
   *
   * @throws {InfraError} On database failure (`[GET_MEDIA_BY_PRODUCER_ID_AND_TYPE]`)
   */
  async getMediaByEntityAndType({
    mediaType,
    producerId,
  }: GetProducerMediaByTypeParams): Promise<MediaAsset[]> {
    try {
      const rows = await db
        .select()
        .from(producerMedia)
        .orderBy(asc(producerMedia.priority), asc(producerMedia.id))
        .where(
          and(
            eq(producerMedia.producerId, producerId),
            eq(producerMedia.mediaType, mediaType)
          )
        )
      return rows.map((row) => ({
        id: row.id,
        mediaType: row.mediaType,
        src: row.src,
        size: row.size,
      }))
    } catch (error) {
      throw dbError(
        '[GET_MEDIA_BY_PRODUCER_ID_AND_TYPE]',
        { mediaType, producerId },
        error
      )
    }
  },
}
