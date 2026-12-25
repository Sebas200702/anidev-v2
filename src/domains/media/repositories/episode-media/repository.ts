/**
 * Episode media repository: stored media assets per episode.
 *
 * @module domains/media/repositories/episode-media/repository
 */
import { db } from '@db/client'
import { episode } from '@db/schemas/episode'
import { episodeMedia } from '@db/schemas/episode-media'
import { wrapDb } from '@shared/errors/db-errors'
import type { MediaAsset } from '@media/types/media-types'
import { and, asc, eq } from 'drizzle-orm'
import type { GetEpisodeMediaByTypeParams } from './types'

/**
 * Loads media assets for an episode.
 *
 * @remarks
 * `episode_media` holds image assets per media type (thumbnails come from the
 * ingestion pipeline under `EPISODE_THUMBNAIL_MEDIA_TYPE`), ordered by
 * `priority` then `id` so the preferred variant wins.
 *
 * Streamed sources (video/subtitles) are not stored: they are resolved on
 * demand and cached by the streaming domain, so this repository never
 * answers for them.
 *
 * @param params - Episode id and requested media type
 * @returns Matching assets, or `[]` when the episode has none
 * @throws {DbError} When the database query fails
 */
export const episodeMediaRepository = {
  /** The anime an episode belongs to, to borrow its artwork. */
  async findAnimeId(episodeId: number): Promise<number | undefined> {
    return wrapDb('[GET_ANIME_ID_BY_EPISODE]', { episodeId }, async () => {
      const rows = await db
        .select({ animeId: episode.animeId })
        .from(episode)
        .where(eq(episode.id, episodeId))
        .limit(1)
      return rows[0]?.animeId
    })
  },

  async getMediaByEntityAndType({
    mediaType,
    episodeId,
  }: GetEpisodeMediaByTypeParams): Promise<MediaAsset[]> {
    return wrapDb(
      '[GET_MEDIA_BY_EPISODE_ID_AND_TYPE]',
      { mediaType, episodeId },
      async () => {
        const rows = await db
          .select()
          .from(episodeMedia)
          .where(
            and(
              eq(episodeMedia.episodeId, episodeId),
              eq(episodeMedia.mediaType, mediaType)
            )
          )
          .orderBy(asc(episodeMedia.priority), asc(episodeMedia.id))

        return rows.map((row) => ({
          id: row.id,
          mediaType: row.mediaType,
          src: row.src,
          size: row.size,
        }))
      }
    )
  },
}
