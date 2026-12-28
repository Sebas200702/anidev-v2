/**
 * Source lookups for the streaming proxy, backed by the playback cache.
 *
 * @module domains/streaming/repositories/episode-source/repository
 * @remarks
 * Sources are no longer rows: the scraper resolves them on demand and
 * {@linkcode module:domains/streaming/cache/episode-playback} keeps them for a
 * day. A source is addressed by its ref (`{episodeId}.{provider}.{audio}`),
 * the stable key the HMAC authorizes. A miss is a plain `undefined`; callers
 * decide whether to resolve again. `headers` are normalized defensively (string
 * values only, empty → `null`) so downstream header merging never sees noise.
 */
import {
  type CachedEpisodePlayback,
  getCachedEpisodePlayback,
} from '@streaming/cache/episode-playback'
import { parseSourceRef } from '@streaming/source-ref'
import type { UpstreamHeaders } from '@streaming/types/streaming-types'
import type {
  EpisodePlaybackSourceRow,
  EpisodeSourceRow,
  EpisodeSubtitleRow,
} from './types'

/**
 * Keeps only string-valued keys from the raw headers; `null` when absent.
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

const loadPlayback = (
  episodeId: number
): Promise<CachedEpisodePlayback | undefined> =>
  getCachedEpisodePlayback(episodeId)

export const episodeSourceRepository = {
  /**
   * Loads the cached source a signed URL authorized.
   *
   * @param ref - Source ref from the signed URL
   * @returns The narrow row plus its episode coordinates (for the on-demand
   * refresh), or `undefined` when the ref is malformed or no longer cached
   */
  async getEpisodeSourceById(
    ref: string
  ): Promise<EpisodeSourceRow | undefined> {
    const parts = parseSourceRef(ref)
    if (!parts) return undefined
    const playback = await loadPlayback(parts.episodeId)
    const source = playback?.sources.find((candidate) => candidate.ref === ref)
    if (!playback || !source) return undefined
    return {
      id: ref,
      src: source.src,
      provider: source.provider,
      headers: normalizeRowHeaders(source.headers),
      episodeId: playback.episodeId,
      malId: playback.malId,
      episodeNumber: playback.episodeNumber,
    }
  },

  /**
   * Loads the cached playback source metadata of one episode, ordered by
   * `priority ASC, ref ASC`.
   *
   * @param episodeId - Surrogate `episode.id`
   * @returns Narrow playback metadata including `src` for server-side
   * playability filtering (omits `headers`; `src` is never exposed to clients)
   */
  async getEpisodeSourcesByEpisodeId(
    episodeId: number
  ): Promise<EpisodePlaybackSourceRow[]> {
    const playback = await loadPlayback(episodeId)
    if (!playback) return []
    return playback.sources.map((source) => ({
      id: source.ref,
      provider: source.provider,
      serverName: source.serverName,
      format: source.format,
      quality: source.quality,
      audio: source.audio,
      priority: source.priority,
      src: source.src,
      audioLanguage: source.audioLanguage,
      hardsubLanguage: source.hardsubLanguage,
      ...(source.thumbnails ? { thumbnailsUrl: source.thumbnails.url } : {}),
      ...(source.skipTimes ? { skipTimes: source.skipTimes } : {}),
    }))
  },

  /**
   * Loads the cached subtitle tracks of one episode, in resolve order.
   *
   * @param episodeId - Surrogate `episode.id`
   * @returns Subtitle rows whose `src` will be sealed into signed VTT paths
   */
  async getEpisodeSubtitlesByEpisodeId(
    episodeId: number
  ): Promise<EpisodeSubtitleRow[]> {
    const playback = await loadPlayback(episodeId)
    if (!playback) return []
    return playback.subtitles.map((track, index) => ({
      id: index + 1,
      ...(track.provider ? { provider: track.provider } : {}),
      language: track.language,
      src: track.src,
    }))
  },
}
