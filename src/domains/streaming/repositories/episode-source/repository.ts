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
import { episodeSource } from '@db/schemas/episode'
import { dbError } from '@shared/errors/db-errors'
import type { UpstreamHeaders } from '../../types/streaming-types'
import type { EpisodeSourceRow } from './types'
import { eq } from 'drizzle-orm'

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
 * @returns The narrow row, or `undefined` when the id is unknown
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
          headers: episodeSource.headers,
        })
        .from(episodeSource)
        .where(eq(episodeSource.id, id))
        .limit(1)

      const row = rows[0]
      if (!row) return undefined
      return {
        id: row.id,
        src: row.src,
        headers: normalizeRowHeaders(row.headers),
      }
    } catch (error) {
      throw dbError(
        'getEpisodeSourceById',
        { table: 'episode_source', id },
        error
      )
    }
  },
}
