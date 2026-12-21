/**
 * m3u8 playlist rewriter — every URI becomes a signed proxy URL.
 *
 * @module domains/streaming/playlist/rewriter
 * @remarks
 * Parses master and media playlists and rewrites EVERY URI (plain URI lines
 * and `URI="…"` tag attributes: `EXT-X-MEDIA`, `EXT-X-KEY`, `EXT-X-MAP`,
 * `EXT-X-STREAM-INF` variants) to origin-relative signed proxy URLs
 * `/api/stream/{sourceId}/{expiry}/{hmac}/{kind}/{sealedBlob}` that inherit
 * the manifest's expiry and signature. Segment and key URIs are rewritten the
 * same way and are later streamed through with Range passthrough.
 *
 * URI resolution mirrors the miruro proxy: relative URIs resolve against the
 * upstream manifest URL (the provider base, not the keeply fetch URL), and
 * keeply-proxied URIs are unwrapped first (`parse_proxy_path` semantics) so
 * the re-sealed blob always carries the resolved provider URL. Rewritten
 * paths are origin-relative, so the player resolves them against the page
 * origin and nothing proxy- or provider-related leaks to the client.
 */
import { PROXY_SUFFIXES } from '@streaming/constants'
import { parseProxyPath, seal } from '@streaming/crypto'
import { streamSourceInvalid } from '@streaming/errors'
import type {
  PlaylistRewriteContext,
  StreamProxyKind,
} from '@streaming/types/streaming-types'

/** `URI="…"` attribute on HLS tags (double quotes per the HLS spec). */
const URI_ATTRIBUTE = /URI="([^"]+)"/g

/** A `.m3u8` extension ending one query parameter (`?t.m3u8&v.m3u8`). */
const QUERY_PLAYLIST = /\.m3u8(?:&|$)/

/**
 * Classifies an absolute URL into the proxy kind used to serve it.
 *
 * @remarks Keeply URLs carry their kind explicitly in the suffix
 * (`/pl.m3u8`, `/seg.jpg`, `/sub.vtt`); provider URLs are classified by
 * extension — `.m3u8` is a playlist, `.vtt` and the `.jpeg`-disguised
 * subtitle/thumbnail tracks are VTT, everything else (opaque tokens, fMP4
 * init/segments, `.mp4`/`.webm` progressive files) streams through the
 * segment path with Range. Some CDNs (`knob`) serve the manifest from an
 * extensionless path and put the extension in the query
 * (`/cdn/<hash>?t.m3u8&v.m3u8`); that counts as a playlist only when the
 * path itself has no extension.
 */
export const classifyStreamKind = (url: string): StreamProxyKind => {
  for (const [kind, suffix] of Object.entries(PROXY_SUFFIXES)) {
    if (url.endsWith(suffix)) return kind as StreamProxyKind
  }
  const [path = '', query = ''] = url.split('#')[0].split('?')
  if (path.endsWith('.m3u8')) return 'pl'
  if (path.endsWith('.vtt') || path.endsWith('.jpeg')) return 'vtt'
  const lastSegment = path.slice(path.lastIndexOf('/') + 1)
  if (!lastSegment.includes('.') && QUERY_PLAYLIST.test(query)) return 'pl'
  return 'seg'
}

/**
 * Resolves one playlist URI to a signed proxy path.
 *
 * @param uri - The URI as written in the manifest (relative or absolute)
 * @param manifestBaseUrl - The upstream manifest URL (provider base)
 * @param context - Signature context inherited from the manifest request
 * @returns Origin-relative signed proxy path
 * @throws {DomainError} `STREAM_SOURCE_INVALID` when the URI cannot resolve
 * or its scheme is neither http(s) nor a `data:`/`blob:` passthrough — failing
 * loudly instead of leaving a provider URL in the client-facing manifest
 */
const toProxyPath = (
  uri: string,
  manifestBaseUrl: string,
  context: PlaylistRewriteContext
): string => {
  let resolved: URL
  try {
    resolved = new URL(uri, manifestBaseUrl)
  } catch {
    throw streamSourceInvalid({ reason: 'unresolvable-playlist-uri' })
  }
  if (resolved.protocol === 'data:' || resolved.protocol === 'blob:') {
    return uri
  }
  if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') {
    throw streamSourceInvalid({ reason: 'unresolvable-playlist-uri' })
  }
  const upstream = parseProxyPath(resolved.toString())
  const kind = classifyStreamKind(resolved.toString())
  return `/api/stream/${context.sourceId}/${context.expiry}/${context.hmac}/${kind}/${seal(upstream)}`
}

/**
 * Rewrites a playlist so every URI points back at the signed proxy.
 *
 * @param manifestText - Raw upstream manifest body (CRLF or LF)
 * @param manifestBaseUrl - The upstream manifest URL (provider base)
 * @param context - Signature context from the manifest request
 * @returns Rewritten manifest text (LF-normalized, structure preserved)
 * @throws {DomainError} `STREAM_SOURCE_INVALID` for an unresolvable URI
 */
export const rewritePlaylist = (
  manifestText: string,
  manifestBaseUrl: string,
  context: PlaylistRewriteContext
): string =>
  manifestText
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim()
      if (!trimmed) return line
      if (trimmed.startsWith('#')) {
        return line.replace(URI_ATTRIBUTE, (_match, uri: string) =>
          ['URI="', toProxyPath(uri, manifestBaseUrl, context), '"'].join('')
        )
      }
      return toProxyPath(trimmed, manifestBaseUrl, context)
    })
    .join('\n')
