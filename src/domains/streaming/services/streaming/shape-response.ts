/**
 * Upstream response shaping for `/api/stream`: playlist rewrite, VTT
 * normalization and raw passthrough with Range metadata.
 *
 * @module domains/streaming/services/streaming/shape-response
 */
import { withIdleTimeout } from '@http/idle-timeout'
import { STREAM_MAX_MANIFEST_BYTES } from '@streaming/constants'
import { normalizeToWebVtt, rewritePlaylist } from '@streaming/playlist'
import type {
  StreamPathParts,
  StreamProxyKind,
} from '@streaming/types/streaming-types'
import { cacheControlFor } from './cache-control'
import { readBoundedText } from './read-text'
import { peekSegmentType } from './segment-type'
import { shapeSpriteResponse, shapeStoryboardResponse } from './storyboard'

/** Playlist MIME types (case-insensitive match on the upstream header). */
const PLAYLIST_MIME = /mpegurl/i

const mimeTypeOf = (response: Response): string =>
  response.headers.get('content-type')?.split(';')[0]?.trim() ||
  'application/octet-stream'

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
 * Segments whose upstream type is disguised (`image/*`, `text/*`,
 * `application/octet-stream`) get their real container type from the first
 * bytes (see `segment-type`); the body is streamed unchanged.
 *
 * @remarks Cache policy: only a full upstream `200` is publicly cacheable
 * (segments, keys, mp4 and subtitle tracks are immutable; playlists get a
 * short TTL). A `206` is never marked public: the edge fetches the full object
 * from origin and serves ranges itself, so a public partial could be cached
 * as if it were the whole file. Anything else is `no-store`.
 */
export const shapeResponse = async (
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
  const body = response.body && withIdleTimeout(response.body)
  // Upstream CDNs disguise MPEG-TS as image/text; Shaka (Chromecast) trusts
  // the type, so segments get the real container type from their bytes.
  const segment =
    kind === 'seg'
      ? await peekSegmentType(body, mimeType, {
          status: response.status,
          contentRange,
        })
      : { mimeType, body }
  return new Response(segment.body, {
    status: response.status,
    headers: {
      'Content-Type': segment.mimeType,
      'Accept-Ranges': 'bytes',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
      'Cache-Control': cacheControlFor(response.status, 'media'),
      ...(contentRange ? { 'Content-Range': contentRange } : {}),
      ...(contentLength ? { 'Content-Length': contentLength } : {}),
    },
  })
}
