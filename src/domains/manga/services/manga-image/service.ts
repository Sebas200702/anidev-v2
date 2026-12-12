/**
 * Page-image proxy for the manga reader.
 *
 * @module domains/manga/services/manga-image/service
 * @remarks
 * Verifies the signed token, guards the upstream host (public DNS names only,
 * re-validated per hop by the upstream fetch), merges the token headers over
 * the per-host defaults and streams the bytes back. Providers hotlink-protect
 * their CDNs (some need a `Referer`), which is why the browser never talks to
 * them directly.
 */
import {
  assertUpstreamHostAllowed,
  mergeRowHeaders,
} from '../../../streaming/hosts'
import { streamUpstreamError } from '../../../streaming/errors'
import { fetchUpstreamStream } from '../../../streaming/services/upstream-fetch'
import { BaseError } from '@shared/errors/base-error'
import { verifyMangaImageToken } from '../manga-image-token'
import { MANGA_IMAGE_FETCH_ATTEMPTS } from './constants'

const EXTENSION_TYPES: Record<string, string> = {
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
}

const guessImageType = (url: string): string => {
  const extension = new URL(url).pathname.split('.').pop()?.toLowerCase() ?? ''
  return EXTENSION_TYPES[extension] ?? 'image/jpeg'
}

/**
 * Fetches an upstream image, retrying transient network failures.
 *
 * @remarks
 * CDNs behind several addresses regularly time out on the first connection of
 * a cold host (`AggregateError [ETIMEDOUT]`); the next attempt succeeds. Typed
 * errors (host refused, upstream status such as a CDN 429) are already
 * classified and bubble up untouched, without a retry; a raw network error
 * that survives every attempt becomes a retryable `STREAM_UPSTREAM_ERROR`
 * instead of an unknown 500.
 */
const fetchWithRetry = async (
  target: Parameters<typeof fetchUpstreamStream>[0]
): Promise<Response> => {
  let lastError: unknown
  for (let attempt = 1; attempt <= MANGA_IMAGE_FETCH_ATTEMPTS; attempt += 1) {
    try {
      return await fetchUpstreamStream(target)
    } catch (error) {
      // A typed error is an upstream verdict (status, host refused): asking
      // again would only feed a 429. Only raw network failures are retried.
      if (error instanceof BaseError) throw error
      lastError = error
    }
  }
  throw streamUpstreamError({ url: target.url }, lastError)
}

export const mangaImageService = {
  /**
   * Fetches one page image behind a signed token.
   *
   * @param token - Token minted by `mintMangaImageToken`
   * @returns A `200` image response, cacheable by the browser only
   * @throws {DomainError} `SIGNATURE_INVALID`, `STREAM_HOST_NOT_ALLOWED`
   * @throws {InfraError} `STREAM_UPSTREAM_ERROR` when the upstream fails or
   * answers with something that is not an image
   */
  async fetchImage(token: string): Promise<Response> {
    const { url, headers } = verifyMangaImageToken(token)
    const base = assertUpstreamHostAllowed(new URL(url).hostname)
    const upstream = await fetchWithRetry({
      url,
      kind: 'seg',
      direct: true,
      headers: mergeRowHeaders(base, headers),
    })

    const upstreamType = upstream.headers.get('content-type')?.split(';')[0]
    const isImage = upstreamType?.startsWith('image/') === true
    const isUntyped =
      !upstreamType || upstreamType === 'application/octet-stream'
    if (!isImage && !isUntyped) {
      await upstream.body?.cancel().catch(() => {})
      throw streamUpstreamError({ url, contentType: upstreamType })
    }
    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': isImage
          ? (upstreamType as string)
          : guessImageType(url),
        'Cache-Control': 'private, max-age=3600',
      },
    })
  },
}
