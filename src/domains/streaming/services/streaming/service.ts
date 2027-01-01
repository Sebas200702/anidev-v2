/**
 * Streaming orchestration — the route-facing service for `/api/stream`.
 *
 * @module domains/streaming/services/streaming/service
 * @remarks
 * Per request (route → service → upstream fetch): configuration gate
 * (`STREAM_NOT_CONFIGURED` without `STREAM_SIGNING_SECRET`), path parse
 * (`./parse-path.ts`), HMAC signature gate (constant-time, expiry enforced,
 * `401 SIGNATURE_INVALID`), cache lookup (the signature authorizes the cached
 * source by serial `id`; manifest requests wait for / trigger a source refresh
 * via `./source-row.ts`), unseal + per-host allow-list before any network
 * call, then fetch + shape (`./shape-response.ts`): HLS rides the keeply
 * proxy, subtitles go direct, playlists are rewritten with signed URIs
 * inheriting this request's signature, and VTT is normalized to `text/vtt`.
 * A client-provided URL is never fetched, so SSRF collapses to the DB row
 * plus the allow-list.
 *
 * Headers and resolved upstream URLs stay server-side: error details never
 * carry them, and no response echoes them (see `errors/index.ts`).
 */
import { env } from '@config/env'
import { streamNotConfigured, streamSourceNotFound } from '@streaming/errors'
import { assertUpstreamHostAllowed, mergeRowHeaders } from '@streaming/hosts'
import { classifyStreamKind, type RenditionChoice } from '@streaming/playlist'
import { resolveProviderStrategy, resolveSealedUrl } from '@streaming/providers'
import {
  type EpisodeSourceRow,
  episodeSourceRepository,
} from '@streaming/repositories/episode-source'
import { fetchUpstreamStream } from '@streaming/services/upstream-fetch'
import { verifyStreamSignature } from '@streaming/signing'
import type { EpisodePlayback } from '@streaming/types/streaming-types'
import { verifyFullStreamSignature } from './full-variant'
import { normalizerFor } from './helpers'
import { invalidPath, parseStreamPath } from './parse-path'
import { loadEpisodePlayback } from './playable-sources'
import { shapeResponse } from './shape-response'
import {
  loadManifestSourceRow,
  loadSubRequestSourceRow,
  serveWithSourceRefresh,
} from './source-row'
import { isStoryboardKind } from './storyboard'
import { withUpstreamFailureRecording } from './upstream-failure'

export { parseStreamPath }

/**
 * Public streaming operations consumed by the API route.
 */
export const streamingService = {
  /**
   * Handles one `/api/stream` request end to end.
   *
   * @param request - Incoming request (the `Range` header is passed through)
   * @param path - The catch-all path param
   * @param choice - Quality and audio a master playlist is narrowed to
   * @returns The player-facing response (raw stream, rewritten playlist, or
   * normalized VTT)
   * @throws {DomainError} `STREAM_NOT_CONFIGURED`, `SIGNATURE_INVALID`,
   * `STREAM_SOURCE_NOT_FOUND`, `STREAM_SOURCE_INVALID`,
   * `STREAM_HOST_NOT_ALLOWED`
   * @throws {InfraError} `STREAM_UPSTREAM_ERROR`, `DB_ERROR`
   */
  async handleStreamRequest(
    request: Request,
    path: string,
    choice: RenditionChoice = {}
  ): Promise<Response> {
    if (!env.STREAM_SIGNING_SECRET) throw streamNotConfigured()

    const parts = parseStreamPath(path)
    if (parts.variant === 'full') {
      verifyFullStreamSignature(parts.sourceId, parts.expiry, parts.hmac)
    } else {
      verifyStreamSignature(parts.sourceId, parts.expiry, parts.hmac)
    }

    const { sourceId } = parts
    const isFull = parts.variant === 'full'
    const row = parts.blob
      ? await loadSubRequestSourceRow(sourceId)
      : await loadManifestSourceRow(sourceId)
    if (!row) throw streamSourceNotFound({ sourceId: parts.sourceId })

    const serve = async (source: EpisodeSourceRow): Promise<Response> => {
      const strategy = resolveProviderStrategy(source.provider, source.src)
      const upstreamUrl = parts.blob
        ? resolveSealedUrl(parts.blob)
        : strategy.resolveSourceUrl(source.src)
      const headers = mergeRowHeaders(
        assertUpstreamHostAllowed(new URL(upstreamUrl).hostname),
        source.headers
      )
      const kind = parts.kind ?? classifyStreamKind(upstreamUrl)
      // The `full` variant only exists for progressive bytes.
      if (isFull && kind !== 'seg') throw invalidPath()

      const response = await fetchUpstreamStream({
        url: upstreamUrl,
        kind,
        headers,
        // The `full` variant always asks for the whole object: the client's
        // Range is the edge's business, never the origin's.
        range: isFull ? undefined : (request.headers.get('range') ?? undefined),
        ...(strategy.usesKeeplyProxy && !isStoryboardKind(kind)
          ? {}
          : { direct: true }),
      })
      const normalize = normalizerFor(
        parts,
        upstreamUrl,
        source,
        headers,
        choice
      )
      return shapeResponse(response, kind, upstreamUrl, parts, normalize)
    }

    if (!parts.blob) return serveWithSourceRefresh(row, serve)
    // Subtitle hosts fail on their own (dead track links): not the source's fault.
    if (parts.kind === 'vtt') return serve(row)
    return withUpstreamFailureRecording(row, request.signal, serve)
  },

  /**
   * Mints fresh per-request signed playback sources (`sub`/`dub`) and subtitle
   * URLs for an episode.
   *
   * @remarks
   * Never cached: signatures embed a TTL and must be minted per request.
   * Honors the optional all-or-none `STREAM_SIGNING_SECRET` invariant: when
   * the secret is unset (or minting throws `STREAM_NOT_CONFIGURED`), returns
   * empty arrays without querying the database or failing the episode detail
   * endpoint.
   *
   * @param episodeId - Surrogate `episode.id`
   * @returns Signed playback sources grouped by `sub`/`dub` (failing sources
   * last, then `priority ASC, id ASC`) and signed VTT subtitle tracks
   * @throws {InfraError} `DB_ERROR` when the database query fails
   */
  async getEpisodePlayback(episodeId: number): Promise<EpisodePlayback> {
    return loadEpisodePlayback(episodeId)
  },

  /**
   * Whether an episode has any stored source, without signing or probing.
   *
   * @param episodeId - Surrogate `episode.id`
   * @throws {InfraError} `DB_ERROR` when the database query fails
   */
  async hasEpisodeSources(episodeId: number): Promise<boolean> {
    const rows =
      await episodeSourceRepository.getEpisodeSourcesByEpisodeId(episodeId)
    return rows.length > 0
  },
}
