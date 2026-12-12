/**
 * Episode coordinates lookup for on-demand source recovery.
 *
 * @module domains/streaming/repositories/episode-coordinates/repository
 * @remarks
 * A source ref only carries the surrogate `episode.id`. When its cached
 * playback is gone (TTL or a Dragonfly restart), the proxy needs the MAL id
 * and episode number to ask the scraper again. `episode` stays in the
 * database; only the source tables are replaced by the cache.
 */
import { db } from '@db/client'
import { episode } from '@db/schemas/episode'
import { dbError } from '@shared/errors/db-errors'
import { eq } from 'drizzle-orm'
import type { SourceRefreshTarget } from '../../services/source-refresh'

export const episodeCoordinatesRepository = {
  /**
   * @param episodeId - Surrogate `episode.id`
   * @returns The coordinates the scraper needs, or `undefined` when unknown
   * @throws {InfraError} `DB_ERROR` when the query fails
   */
  async getByEpisodeId(
    episodeId: number
  ): Promise<SourceRefreshTarget | undefined> {
    try {
      const rows = await db
        .select({
          episodeId: episode.id,
          malId: episode.animeId,
          episodeNumber: episode.number,
        })
        .from(episode)
        .where(eq(episode.id, episodeId))
        .limit(1)
      return rows[0]
    } catch (error) {
      throw dbError(
        'getEpisodeCoordinates',
        { table: 'episode', episodeId },
        error
      )
    }
  },
}
