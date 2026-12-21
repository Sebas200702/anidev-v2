/**
 * Quality normalization wiring for the stream proxy.
 *
 * @module domains/streaming/services/streaming/helpers
 */
import type {
  StreamPathParts,
  UpstreamHeaders,
} from '@streaming/types/streaming-types'
import {
  createHeadFetch,
  normalizePlaylistQuality,
} from '@streaming/services/variant-probe'

/**
 * Builds the manifest normalizer of one source request.
 *
 * @remarks Applies to the top-level manifest only: rewritten sub-requests
 * (variants, segments) carry a sealed `blob` and get no normalizer.
 *
 * @param parts - Parsed stream path
 * @param upstreamUrl - Upstream URL of the manifest
 * @param source - Source row (only its provider is read)
 * @param headers - Merged upstream headers of the source's host
 * @returns A function from raw playlist text to the text to rewrite, or
 * `undefined` for a sub-request
 */
export const normalizerFor = (
  parts: StreamPathParts,
  upstreamUrl: string,
  source: { provider?: string | null },
  headers: UpstreamHeaders
): ((text: string) => Promise<string>) | undefined =>
  parts.blob
    ? undefined
    : (text) =>
        normalizePlaylistQuality({
          sourceId: parts.sourceId,
          text,
          baseUrl: upstreamUrl,
          provider: source.provider ?? '',
          hasPeerSources: false,
          headFetch: createHeadFetch(headers),
        })
