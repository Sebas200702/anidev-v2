/**
 * Streaming orchestration — the route-facing service for `/api/stream`.
 *
 * @module domains/streaming/services/streaming/service
 * @remarks
 * Per request (route → service → upstream fetch):
 *
 * 1. **Configuration gate** — without `STREAM_SIGNING_SECRET` the request
 *    answers the typed `STREAM_NOT_CONFIGURED` error (owner decision #2:
 *    optional all-or-none, the deployment never crashes at import).
 * 2. **Path parse** — the catch-all segments must be the manifest shape
 *    (`{sourceId}/{expiry}/{hmac}`) or a rewritten sub-request
 *    (`…/{kind}/{sealedBlob}` with `kind` `pl`/`seg`/`vtt`), or the cacheable
 *    mp4 variant (`{sourceId}/{expiry}/{hmac}/full`, signed over
 *    `sourceId|expiry|full`, upstream fetched without the client's `Range`).
 * 3. **Signature gate** — HMAC-SHA256 over `sourceId|expiry`, constant-time
 *    compared, with expiry enforcement; failures are `401 SIGNATURE_INVALID`.
 * 4. **Cache lookup** — the signature authorizes the cached source by its
 *    serial `id`; the row must still exist, and its `headers` jsonb overrides
 *    the per-host defaults. For the manifest request the row's `src` holds the
 *    SEALED token (opaque string); for rewritten sub-requests the target comes
 *    from the path blob, sealed by this same proxy. A client-provided URL is
 *    never fetched — SSRF collapses to the DB row plus the per-host allow-list.
 *    Manifest requests first wait for an in-flight refresh of the episode and
 *    refresh it once more if the upstream refuses the stored link
 *    (`./source-row.ts`); the row id survives, so the signature stays valid.
 * 5. **Unseal + allow-list** — the sealed payload unseals to the absolute
 *    upstream URL and its host must be in the per-host map before any network
 *    call.
 * 6. **Fetch + shape** — HLS rides the keeply proxy (s1 → s2 serve-time
 *    fallback), subtitles go direct; playlists are rewritten with signed URIs
 *    inheriting this request's signature, segments/keys stream through with
 *    Range passthrough, and VTT tracks are normalized to `text/vtt`.
 *
 * Headers and resolved upstream URLs stay server-side: error details never
 * carry them, and no response echoes them (see `errors/index.ts`).
 */
import { env } from '@config/env'
import { DomainError, ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { STREAM_KINDS, STREAM_MAX_MANIFEST_BYTES } from '@streaming/constants'
import { SOURCE_REF_PATTERN } from '@streaming/source-ref'
import {
  assertUpstreamHostAllowed,
  isUpstreamHostAllowed,
  mergeRowHeaders,
} from '@streaming/hosts'
import { resolveSourceLanguageMetadata } from '@streaming/languages'
import {
  classifyStreamKind,
  normalizeToWebVtt,
  rewritePlaylist,
} from '@streaming/playlist'
import { resolveProviderStrategy, resolveSealedUrl } from '@streaming/providers'
import {
  type EpisodeSourceRow,
  episodeSourceRepository,
} from '@streaming/repositories/episode-source'
import { mintStoryboardUrl, verifyStreamSignature } from '@streaming/signing'
import { streamNotConfigured, streamSourceNotFound } from '@streaming/errors'
import type {
  EpisodePlayback,
  EpisodePlaybackSource,
  StreamPathParts,
  StreamProxyKind,
} from '@streaming/types/streaming-types'
import { getFailureCounts } from '@streaming/cache/source-health'
import { fetchUpstreamStream } from '@streaming/services/upstream-fetch'
import { cacheControlFor } from './cache-control'
import { FULL_VARIANT_SEGMENT } from './constants'
import { verifyFullStreamSignature } from './full-variant'
import { normalizerFor } from './helpers'
import { readBoundedText } from './read-text'
import {
  isStoryboardKind,
  shapeSpriteResponse,
  shapeStoryboardResponse,
} from './storyboard'
import {
  loadManifestSourceRow,
  loadSubRequestSourceRow,
  serveWithSourceRefresh,
} from './source-row'
import { mintPlaybackUrl } from './playback-url'
import { mintEpisodeSubtitles } from './subtitles'
import { rankWithAlternatives } from './util'

const MANIFEST_SEGMENTS = 3
const FULL_VARIANT_SEGMENTS = 4
const SUB_REQUEST_SEGMENTS = 5
const EXPIRY_PATTERN = /^\d+$/
const HMAC_PATTERN = /^[0-9a-f]{64}$/
const SEALED_BLOB_PATTERN = /^[A-Za-z0-9_-]+$/

/** Playlist MIME types (case-insensitive match on the upstream header). */
const PLAYLIST_MIME = /mpegurl/i

const invalidPath = () =>
  new ValidationError(ErrorCodes.VALIDATION_ERROR, 'Invalid stream path')

const mimeTypeOf = (response: Response): string =>
  response.headers.get('content-type')?.split(';')[0]?.trim() ||
  'application/octet-stream'

/**
 * Parses the catch-all path into its typed parts.
 *
 * @param path - The `[...path]` param (segment-separated)
 * @returns The typed parts; `kind`/`blob` are `null` for the manifest shape
 * @throws {ValidationError} For any shape violation — wrong depth,
 * non-numeric id/expiry, non-64-hex hmac, unknown kind, or non-base64url blob
 */
export const parseStreamPath = (path: string): StreamPathParts => {
  const parts = path.split('/')
  const isManifest = parts.length === MANIFEST_SEGMENTS
  const isSubRequest = parts.length === SUB_REQUEST_SEGMENTS
  const isFull =
    parts.length === FULL_VARIANT_SEGMENTS && parts[3] === FULL_VARIANT_SEGMENT
  if (!isManifest && !isSubRequest && !isFull) throw invalidPath()

  const [sourceId = '', expiry = '', hmac = ''] = parts
  if (
    !SOURCE_REF_PATTERN.test(sourceId) ||
    !EXPIRY_PATTERN.test(expiry) ||
    !HMAC_PATTERN.test(hmac)
  ) {
    throw invalidPath()
  }
  if (isManifest) {
    return { sourceId, expiry, hmac, kind: null, blob: null }
  }
  if (isFull) {
    return { sourceId, expiry, hmac, kind: null, blob: null, variant: 'full' }
  }

  const [kindText = '', blob = ''] = parts.slice(3)
  if (
    !STREAM_KINDS.includes(kindText as StreamProxyKind) ||
    !SEALED_BLOB_PATTERN.test(blob)
  ) {
    throw invalidPath()
  }
  return { sourceId, expiry, hmac, kind: kindText as StreamProxyKind, blob }
}

const readManifestText = (response: Response): Promise<string> =>
  readBoundedText(response, STREAM_MAX_MANIFEST_BYTES)

/**
 * Shapes the upstream response for the player.
 *
 * @remarks Playlists are read (budgeted), rewritten with signed URIs
 * inheriting the manifest's signature, and served with a short public TTL (the
 * URLs are identical for every viewer inside one expiry window). Subtitle tracks are normalized to `text/vtt` — upstream serves the
 * WEBVTT payload as `.jpeg`. Everything else streams through with the Range
 * metadata mirrored from upstream (`206`, `Content-Range`, `Content-Length`).
 *
 * @remarks Cache policy: only a full upstream `200` is publicly cacheable
 * (segments, keys, mp4 and subtitle tracks are immutable; playlists get a
 * short TTL). A `206` is never marked public: the edge fetches the full object
 * from origin and serves ranges itself, so a public partial could be cached
 * as if it were the whole file. Anything else is `no-store`.
 */
const shapeResponse = async (
  response: Response,
  kind: StreamProxyKind,
  upstreamUrl: string,
  parts: StreamPathParts,
  normalize?: (text: string) => Promise<string>
): Promise<Response> => {
  if (kind === 'sb') {
    return shapeStoryboardResponse(response, upstreamUrl, parts)
  }
  if (kind === 'sp') return shapeSpriteResponse(response)
  const mimeType = mimeTypeOf(response)

  if (PLAYLIST_MIME.test(mimeType)) {
    const raw = await readManifestText(response)
    const text = normalize ? await normalize(raw) : raw
    const rewritten = rewritePlaylist(text, upstreamUrl, {
      sourceId: parts.sourceId,
      expiry: parts.expiry,
      hmac: parts.hmac,
    })
    return new Response(rewritten, {
      status: response.status,
      headers: {
        'Content-Type': 'application/vnd.apple.mpegurl',
        'Cache-Control': cacheControlFor(response.status, 'playlist'),
      },
    })
  }

  if (kind === 'vtt') {
    const text = await readManifestText(response)
    const vtt = normalizeToWebVtt(text)
    return new Response(vtt, {
      status: response.status,
      headers: {
        'Content-Type': 'text/vtt; charset=utf-8',
        'Cache-Control': cacheControlFor(response.status, 'media'),
      },
    })
  }

  const contentRange = response.headers.get('content-range')
  const contentLength = response.headers.get('content-length')
  return new Response(response.body, {
    status: response.status,
    headers: {
      'Content-Type': mimeType,
      'Accept-Ranges': 'bytes',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
      'Cache-Control': cacheControlFor(response.status, 'media'),
      ...(contentRange ? { 'Content-Range': contentRange } : {}),
      ...(contentLength ? { 'Content-Length': contentLength } : {}),
    },
  })
}

const isPlayableSource = (row: { provider: string; src?: string }): boolean => {
  if (row.src === undefined) return true
  try {
    const resolvedUrl = resolveProviderStrategy(
      row.provider,
      row.src
    ).resolveSourceUrl(row.src)
    return isUpstreamHostAllowed(new URL(resolvedUrl).hostname)
  } catch {
    return false
  }
}

/** Signed storyboard path for a source; nothing when it has none or its host is unsafe. */
const storyboardOf = (row: {
  id: string
  thumbnailsUrl?: string
}): { thumbnailsUrl?: string } => {
  if (!row.thumbnailsUrl) return {}
  try {
    const target = new URL(row.thumbnailsUrl)
    if (target.protocol !== 'https:') return {}
    if (!isUpstreamHostAllowed(target.hostname)) return {}
    return { thumbnailsUrl: mintStoryboardUrl(row.id, row.thumbnailsUrl) }
  } catch (error) {
    if (
      error instanceof DomainError &&
      error.code === ErrorCodes.STREAM_NOT_CONFIGURED
    ) {
      throw error
    }
    return {}
  }
}

const collectPlayableSources = async (
  episodeId: number,
  sourceRows: Awaited<
    ReturnType<typeof episodeSourceRepository.getEpisodeSourcesByEpisodeId>
  >,
  hasExternalSubtitles: boolean
): Promise<{
  sub: EpisodePlaybackSource[]
  dub: EpisodePlaybackSource[]
  primarySourceId: string | undefined
}> => {
  const sub: EpisodePlaybackSource[] = []
  const dub: EpisodePlaybackSource[] = []
  let primarySourceId: string | undefined

  for (const row of sourceRows) {
    if (row.audio !== 'sub' && row.audio !== 'dub') continue
    if (!isPlayableSource(row)) continue
    const languageMeta = resolveSourceLanguageMetadata(
      row.provider,
      row.audio,
      hasExternalSubtitles,
      row
    )
    const source: EpisodePlaybackSource = {
      id: row.id,
      provider: row.provider,
      serverName: row.serverName,
      format: row.format,
      quality: row.quality,
      priority: row.priority,
      url: await mintPlaybackUrl(row),
      ...languageMeta,
      ...storyboardOf(row),
    }
    primarySourceId ??= row.id
    if (row.audio === 'sub') {
      sub.push(source)
    } else {
      dub.push(source)
    }
  }

  // Fail-open: counts are empty when the failure store is down.
  const failureCounts = await getFailureCounts(
    episodeId,
    [...sub, ...dub].map(({ id }) => id)
  )
  return {
    sub: rankWithAlternatives(sub, failureCounts),
    dub: rankWithAlternatives(dub, failureCounts),
    primarySourceId,
  }
}

/**
 * Public streaming operations consumed by the API route.
 */
export const streamingService = {
  /**
   * Handles one `/api/stream` request end to end.
   *
   * @param request - Incoming request (the `Range` header is passed through)
   * @param path - The catch-all path param
   * @returns The player-facing response (raw stream, rewritten playlist, or
   * normalized VTT)
   * @throws {DomainError} `STREAM_NOT_CONFIGURED`, `SIGNATURE_INVALID`,
   * `STREAM_SOURCE_NOT_FOUND`, `STREAM_SOURCE_INVALID`,
   * `STREAM_HOST_NOT_ALLOWED`
   * @throws {InfraError} `STREAM_UPSTREAM_ERROR`, `DB_ERROR`
   */
  async handleStreamRequest(request: Request, path: string): Promise<Response> {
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
      const normalize = normalizerFor(parts, upstreamUrl, source, headers)
      return shapeResponse(response, kind, upstreamUrl, parts, normalize)
    }

    return parts.blob ? serve(row) : serveWithSourceRefresh(row, serve)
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
    const empty: EpisodePlayback = { sub: [], dub: [], subtitles: [] }
    if (!env.STREAM_SIGNING_SECRET) return empty

    const [sourceRows, subtitleRows] = await Promise.all([
      episodeSourceRepository.getEpisodeSourcesByEpisodeId(episodeId),
      episodeSourceRepository.getEpisodeSubtitlesByEpisodeId(episodeId),
    ])

    try {
      const { sub, dub, primarySourceId } = await collectPlayableSources(
        episodeId,
        sourceRows,
        subtitleRows.length > 0
      )
      const subtitles = mintEpisodeSubtitles(
        [...sub, ...dub],
        primarySourceId,
        subtitleRows
      )
      return { sub, dub, subtitles }
    } catch (error) {
      if (
        error instanceof DomainError &&
        error.code === ErrorCodes.STREAM_NOT_CONFIGURED
      ) {
        return empty
      }
      throw error
    }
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
