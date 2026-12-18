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
import { assertUpstreamHostAllowed } from '../../../streaming/hosts'
import {
  streamHostNotAllowed,
  streamUpstreamError,
} from '../../../streaming/errors'
import {
  cacheMangaImage,
  getCachedMangaImage,
} from '../../cache/manga-image-cache'
import type { CachedMangaImage } from '../../cache/manga-image-cache'
import { verifyMangaImageToken } from '../manga-image-token'
import { resolveMangaImageCacheTtl, resolveMangaImageHeaders } from './hosts'
import { LIGHT_KEY_SUFFIX, lightenImage } from './light'
import type { MangaImageSize } from './light'
import { fetchImageWithRetry } from './retry'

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

/** Concurrent requests for one image share a single upstream fetch. */
const inFlight = new Map<string, Promise<CachedMangaImage>>()

const loadFromUpstream = async (
  url: string,
  headers: Record<string, string> | undefined
): Promise<CachedMangaImage> => {
  const { hostname } = new URL(url)
  const upstream = await fetchImageWithRetry({
    url,
    kind: 'seg',
    direct: true,
    headers: resolveMangaImageHeaders(hostname, headers),
  })
  const upstreamType = upstream.headers.get('content-type')?.split(';')[0]
  const isImage = upstreamType?.startsWith('image/') === true
  const isUntyped = !upstreamType || upstreamType === 'application/octet-stream'
  if (!isImage && !isUntyped) {
    await upstream.body?.cancel().catch(() => {})
    throw streamUpstreamError({ url, contentType: upstreamType })
  }
  const contentType = isImage ? (upstreamType as string) : guessImageType(url)
  const body = Buffer.from(await upstream.arrayBuffer())
  await cacheMangaImage(
    url,
    contentType,
    body,
    resolveMangaImageCacheTtl(hostname)
  )
  return { contentType, body }
}

const toResponse = (
  { contentType, body }: CachedMangaImage,
  cacheState: 'hit' | 'miss'
): Response =>
  new Response(new Uint8Array(body), {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(body.length),
      'Cache-Control': 'private, max-age=3600',
      'X-Manga-Cache': cacheState,
    },
  })

/** The image in the size asked; the light copy is kept for the next reader. */
const toSize = async (
  url: string,
  image: CachedMangaImage,
  size: MangaImageSize,
  cacheState: 'hit' | 'miss'
): Promise<Response> => {
  const light = size === 'light' ? await lightenImage(image) : undefined
  if (!light) return toResponse(image, cacheState)
  await cacheMangaImage(
    `${url}${LIGHT_KEY_SUFFIX}`,
    light.contentType,
    light.body,
    resolveMangaImageCacheTtl(new URL(url).hostname)
  )
  return toResponse(light, cacheState)
}

export const mangaImageService = {
  /**
   * Fetches one page image behind a signed token, through the Dragonfly cache.
   *
   * @param token - Token minted by `mintMangaImageToken`
   * @returns A `200` image response, cacheable by the browser only
   * @throws {DomainError} `SIGNATURE_INVALID`, `STREAM_HOST_NOT_ALLOWED`
   * (also for a non-`https` URL)
   * @throws {InfraError} `STREAM_UPSTREAM_ERROR` when the upstream fails or
   * answers with something that is not an image
   */
  async fetchImage(
    token: string,
    size: MangaImageSize = 'original'
  ): Promise<Response> {
    const { url, headers } = verifyMangaImageToken(token)
    // The host guard runs before the cache so a poisoned token never reads it.
    const target = new URL(url)
    if (target.protocol !== 'https:') throw streamHostNotAllowed({ url })
    assertUpstreamHostAllowed(target.hostname)
    if (size === 'light') {
      const kept = await getCachedMangaImage(`${url}${LIGHT_KEY_SUFFIX}`)
      if (kept) return toResponse(kept, 'hit')
    }
    const cached = await getCachedMangaImage(url)
    if (cached) return toSize(url, cached, size, 'hit')

    let pending = inFlight.get(url)
    if (!pending) {
      pending = loadFromUpstream(url, headers).finally(() =>
        inFlight.delete(url)
      )
      inFlight.set(url, pending)
    }
    return toSize(url, await pending, size, 'miss')
  },
}
