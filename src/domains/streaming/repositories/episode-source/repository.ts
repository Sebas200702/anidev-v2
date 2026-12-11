/**
 * `episode_source` lookup for the streaming proxy.
 *
 * @module domains/streaming/repositories/episode-source/repository
 * @remarks
 * One query, by the serial `id` — the stable key the HMAC authorizes. The
 * `headers` jsonb is normalized defensively at the mapping boundary (string
 * values only, empty → `null`) so downstream header merging never sees DB
 * noise. Failures wrap in the shared `dbError` factory (500 `DB_ERROR`).
 */
import { db } from '@db/client'
import { episode, episodeSource, episodeSubtitle } from '@db/schemas/episode'
import { dbError } from '@shared/errors/db-errors'
import type { UpstreamHeaders } from '../../types/streaming-types'
import type {
  EpisodePlaybackSourceRow,
  EpisodeSourceRow,
  EpisodeSubtitleRow,
} from './types'
import { asc, eq } from 'drizzle-orm'

/**
 * Keeps only string-valued keys from the raw jsonb; `null` when absent.
 *
 * @internal
 */
const normalizeRowHeaders = (raw: unknown): UpstreamHeaders | null => {
  if (raw === null || typeof raw !== 'object') return null
  const headers: UpstreamHeaders = {}
  let hasAny = false
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') {
      headers[key] = value
      hasAny = true
    }
  }
  return hasAny ? headers : null
}

/**
 * Loads the streaming source row the signature authorized.
 *
 * @param id - Serial `episode_source.id` from the signed URL
 * @returns The narrow row plus its episode coordinates (for the on-demand
 * refresh), or `undefined` when the id is unknown
 * @throws {DbError} When the database query fails
 */
export const episodeSourceRepository = {
  async getEpisodeSourceById(
    id: number
  ): Promise<EpisodeSourceRow | undefined> {
    try {
      const rows = await db
        .select({
          id: episodeSource.id,
          src: episodeSource.src,
          provider: episodeSource.provider,
          headers: episodeSource.headers,
          episodeId: episodeSource.episodeId,
          malId: episode.animeId,
          episodeNumber: episode.number,
        })
        .from(episodeSource)
        .innerJoin(episode, eq(episode.id, episodeSource.episodeId))
        .where(eq(episodeSource.id, id))
        .limit(1)

      const row = rows[0]
      if (!row) return undefined
      const { provider, headers, ...rest } = row
      return {
        ...rest,
        ...(provider ? { provider } : {}),
        headers: normalizeRowHeaders(headers),
      }
    } catch (error) {
      throw dbError(
        'getEpisodeSourceById',
        { table: 'episode_source', id },
        error
      )
    }
  },

  /**
   * Loads all playback source metadata rows for one episode, ordered by
   * `priority ASC, id ASC`.
   *
   * @param episodeId - Surrogate `episode.id`
   * @returns Narrow playback metadata rows including `src` for server-side
   * playability filtering (omits `headers`; `src` is never exposed to clients)
   * @throws {InfraError} When the database query fails
   */
  async getEpisodeSourcesByEpisodeId(
    episodeId: number
  ): Promise<EpisodePlaybackSourceRow[]> {
    try {
      return await db
        .select({
          id: episodeSource.id,
          provider: episodeSource.provider,
          serverName: episodeSource.serverName,
          format: episodeSource.format,
          quality: episodeSource.quality,
          audio: episodeSource.audio,
          priority: episodeSource.priority,
          src: episodeSource.src,
          audioLanguage: episodeSource.audioLanguage,
          hardsubLanguage: episodeSource.hardsubLanguage,
        })
        .from(episodeSource)
        .where(eq(episodeSource.episodeId, episodeId))
        .orderBy(asc(episodeSource.priority), asc(episodeSource.id))
    } catch (error) {
      throw dbError(
        'getEpisodeSourcesByEpisodeId',
        { table: 'episode_source', episodeId },
        error
      )
    }
  },

  /**
   * Loads all subtitle tracks for one episode, ordered by `id ASC`.
   *
   * @param episodeId - Surrogate `episode.id`
   * @returns Subtitle rows whose `src` will be sealed into signed VTT paths
   * @throws {InfraError} When the database query fails
   */
  async getEpisodeSubtitlesByEpisodeId(
    episodeId: number
  ): Promise<EpisodeSubtitleRow[]> {
    try {
      return await db
        .select({
          id: episodeSubtitle.id,
          language: episodeSubtitle.language,
          src: episodeSubtitle.src,
        })
        .from(episodeSubtitle)
        .where(eq(episodeSubtitle.episodeId, episodeId))
        .orderBy(asc(episodeSubtitle.id))
    } catch (error) {
      throw dbError(
        'getEpisodeSubtitlesByEpisodeId',
        { table: 'episode_subtitle', episodeId },
        error
      )
    }
  },
}
