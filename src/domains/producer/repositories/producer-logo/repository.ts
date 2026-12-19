/**
 * Data access for the logo of a producer.
 *
 * @module domains/producer/repositories/producer-logo/repository
 */
import { db } from '@db/client'
import { producerMedia } from '@db/schemas/producer-media'
import { PRODUCER_LOGO_MEDIA_TYPE } from '@producer/constants'
import { wrapDb } from '@shared/errors/db-errors'
import { and, eq } from 'drizzle-orm'

/** Repository for `producer_media` logos. */
export const producerLogoRepository = {
  /**
   * Whether the producer has a logo the media route can serve.
   *
   * @param malId - MyAnimeList producer id
   * @throws {InfraError} On database failure
   */
  async hasLogo(malId: number): Promise<boolean> {
    return wrapDb('[GET_PRODUCER_LOGO]', { malId }, async () => {
      const rows = await db
        .select({ id: producerMedia.id })
        .from(producerMedia)
        .where(
          and(
            eq(producerMedia.producerId, malId),
            eq(producerMedia.mediaType, PRODUCER_LOGO_MEDIA_TYPE)
          )
        )
        .limit(1)
      return rows.length > 0
    })
  },
}
