/**
 * Open Graph image endpoint.
 *
 * @module pages/og/[...path]
 *
 * **Route:** `GET /og/default.png`, `GET /og/<section>/<id>.png`,
 * `GET /og/<section>/<id>/<tab>.png`
 *
 * **Authentication:** Public. Build the URL with `buildOgImageUrl`.
 *
 * Renders a 1200x630 PNG for an entity page (or one of its tabs) with the
 * AniDev mark. Adult entities answer with the branded default. A cache miss
 * spends the strict media miss budget ({@link chargeMediaMiss}); hits are
 * served from the on-disk media cache.
 *
 * | Status | When |
 * |--------|------|
 * | 200 | PNG (public edge cache) |
 * | 404 | Unknown section, tab or id, or the entity does not exist |
 * | 429 | Miss budget (`rl:media:<ip>`) exhausted; has `Retry-After` |
 * | 503 | Catalog unavailable; has `Retry-After`, never cached |
 */
import type { APIRoute } from 'astro'
import { InfraError, RateLimitedError } from '@shared/errors/app-error'
import {
  chargeMediaMiss,
  createRateLimitedResponse,
  getClientIp,
} from '@middleware/rate-limit'
import { OG_CACHE_CONTROL } from '@seo/constants/og-image'
import { OgNotFoundError, getOgImage } from '@seo/services/og-image'
import { parseOgImagePath } from '@seo/utils/og-image/params'

const NOT_FOUND_CACHE_CONTROL = 'public, max-age=60, s-maxage=300'
const RETRY_AFTER_SECONDS = '30'

export const GET: APIRoute = async ({ params, request }) => {
  const target = parseOgImagePath(params.path ?? '')
  if (!target) {
    return new Response(null, {
      status: 404,
      headers: { 'Cache-Control': NOT_FOUND_CACHE_CONTROL },
    })
  }
  try {
    const image = await getOgImage(target, {
      onCacheMiss: () => chargeMediaMiss(getClientIp(request)),
    })
    return new Response(new Uint8Array(image.buffer), {
      headers: {
        'Content-Type': image.mimeType,
        'Cache-Control': OG_CACHE_CONTROL,
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    if (error instanceof RateLimitedError) {
      return createRateLimitedResponse(error.retryAfterSeconds)
    }
    if (error instanceof OgNotFoundError) {
      return new Response(null, {
        status: 404,
        headers: { 'Cache-Control': NOT_FOUND_CACHE_CONTROL },
      })
    }
    if (error instanceof InfraError) {
      return new Response(null, {
        status: 503,
        headers: {
          'Retry-After': RETRY_AFTER_SECONDS,
          'Cache-Control': 'no-store',
        },
      })
    }
    throw error
  }
}
