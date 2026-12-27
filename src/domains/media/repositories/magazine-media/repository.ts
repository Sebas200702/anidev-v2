/**
 * Stored media of a magazine, in priority order.
 *
 * @module domains/media/repositories/magazine-media/repository
 */
import { db } from '@db/client'
import { magazineMedia } from '@db/schemas/magazine-media'
import { MAGAZINE_LOGO_MEDIA_TYPE } from '@media/constants'
import { wrapDb } from '@shared/errors/db-errors'
import { and, asc, eq } from 'drizzle-orm'
import type { GetMagazineMediaByTypeParams, MagazineMediaAsset } from './types'

const getMediaByEntityAndType = async ({
  mediaType,
  magazineId,
}: GetMagazineMediaByTypeParams): Promise<MagazineMediaAsset[]> =>
  wrapDb('[GET_MEDIA_BY_MAGAZINE_ID_AND_TYPE]', { mediaType, magazineId }, () =>
    db
      .select({
        id: magazineMedia.id,
        mediaType: magazineMedia.mediaType,
        src: magazineMedia.src,
        size: magazineMedia.size,
        license: magazineMedia.license,
        licenseUrl: magazineMedia.licenseUrl,
        author: magazineMedia.author,
        filePageUrl: magazineMedia.filePageUrl,
      })
      .from(magazineMedia)
      .where(
        and(
          eq(magazineMedia.magazineId, magazineId),
          eq(magazineMedia.mediaType, mediaType)
        )
      )
      .orderBy(asc(magazineMedia.priority), asc(magazineMedia.id))
  )

export const magazineMediaRepository = {
  getMediaByEntityAndType,

  /** The logos of a magazine. */
  getMediaByMagazineId: (magazineId: number) =>
    getMediaByEntityAndType({
      magazineId,
      mediaType: MAGAZINE_LOGO_MEDIA_TYPE,
    }),
}
