/**
 * @module domains/media/repositories/staff-media/repository
 * @remarks Database access for staff media assets stored in the `staffMedia` table.
 */
import { db } from '@db/client'
import { staffMedia } from '@db/schemas/staff-media'
import { wrapDb } from '@shared/errors/db-errors'
import { and, asc, eq } from 'drizzle-orm'
import type { MediaAsset } from '@media/types/media-types'
import type { GetStaffMediaByTypeParams } from './types'

/**
 * Reads media assets linked to staff records.
 *
 * @remarks Maps selected rows into the shared {@link MediaAsset} shape (`id`, `mediaType`,
 * `src`, `size`) for consistency with other entity repositories.
 * @see {@link mediaService.resolveMedia} for semantic path resolution
 * @example
 * ```typescript
 * const icons = await staffMediaRepository.getMediaByEntityAndType({
 *   staffId: 50,
 *   mediaType: 'icon',
 * })
 * ```
 */
export const staffMediaRepository = {
  /**
   * Loads media assets for a staff member filtered by media type.
   *
   * @remarks Results are ordered ascending by `id`. Row fields are projected into the
   * {@link MediaAsset} interface before returning.
   * @param params - Staff ID and media type filter
   * @returns Matching {@link MediaAsset} rows ordered by ID
   * @throws {DbError} When the database query fails
   * @see {@link mapFilteredMediaAssets} for size/source filtering after load
   * @example
   * ```typescript
   * const assets = await staffMediaRepository.getMediaByEntityAndType({
   *   staffId: 50,
   *   mediaType: 'icon',
   * })
   * ```
   */
  async getMediaByEntityAndType({
    mediaType,
    staffId,
  }: GetStaffMediaByTypeParams): Promise<MediaAsset[]> {
    return wrapDb(
      '[GET_MEDIA_BY_STAFF_ID_AND_TYPE]',
      { mediaType, staffId },
      async () => {
        const rows = await db
          .select()
          .from(staffMedia)
          .orderBy(asc(staffMedia.id))
          .where(
            and(
              eq(staffMedia.staffId, staffId),
              eq(staffMedia.mediaType, mediaType)
            )
          )

        return rows.map((row) => ({
          id: row.id,
          mediaType: row.mediaType,
          src: row.src,
          size: row.size,
        }))
      }
    )
  },

  /**
   * Loads every asset of one person, preferred first (`priority`, `id`).
   *
   * @throws {DbError} When the database query fails
   */
  async getMediaByStaffId(staffId: number): Promise<MediaAsset[]> {
    return wrapDb('[getMediaByStaffId]', { staffId }, async () => {
      return await db
        .select({
          id: staffMedia.id,
          mediaType: staffMedia.mediaType,
          src: staffMedia.src,
          size: staffMedia.size,
          duplicateOf: staffMedia.duplicateOf,
          license: staffMedia.license,
          licenseUrl: staffMedia.licenseUrl,
          author: staffMedia.author,
          filePageUrl: staffMedia.filePageUrl,
        })
        .from(staffMedia)
        .where(eq(staffMedia.staffId, staffId))
        .orderBy(asc(staffMedia.priority), asc(staffMedia.id))
    })
  },
}
