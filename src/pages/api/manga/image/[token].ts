/**
 * Manga page-image proxy endpoint.
 *
 * @module pages/api/manga/image/[token]
 *
 * **Route:** `GET /api/manga/image/:token`
 *
 * **Authentication:** Public — the signed, expiring token is the credential.
 *
 * Serves one page image fetched server-side (providers hotlink-protect their
 * CDNs). Rate-limited in its own per-IP bucket because a chapter is dozens of
 * requests.
 *
 * @see {@link mangaImageRequestSchema} — request validation schema
 * @see {@link mangaImageService.fetchImage} — token check and fetch
 */
import type { APIRoute } from 'astro'
import { withZodValidation } from '@http/with-validation'
import { mangaImageRequestSchema } from '@manga/schemas/manga-chapters-schema'
import { mangaImageService } from '@manga/services/manga-image'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { createErrorResponse } from '@shared/http/create-api-response-util'

/**
 * Proxies one signed page image.
 *
 * @remarks
 * **Success response** — NOT a JSON envelope: the raw image (`200`,
 * `Cache-Control: private, max-age=3600`).
 *
 * **Error responses** (JSON envelope)
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `STREAM_HOST_NOT_ALLOWED` | Upstream host is not a public DNS name |
 * | 401 | `SIGNATURE_INVALID` | Token forged, malformed or expired |
 * | 404 | `STREAM_NOT_CONFIGURED` | `STREAM_SIGNING_SECRET` is not set |
 * | 503 | `STREAM_UPSTREAM_ERROR` | Upstream failed or did not return an image |
 */
export const GET: APIRoute = withZodValidation(mangaImageRequestSchema)(
  async ({ validated }) => {
    try {
      return await mangaImageService.fetchImage(
        validated.params.token,
        validated.query?.size
      )
    } catch (error) {
      const { payload, headers } = createErrorResponse(error)
      return jsonResponse(payload, headers, payload.status)
    }
  }
)
