/**
 * `PUT /api/user/manga-progress` — saves where the signed-in user stopped in a
 * manga (chapter and 0-based page), one row per manga. The session decides
 * whose position it is. `204` without a body.
 *
 * @module pages/api/user/manga-progress
 *
 * | Status | When |
 * |--------|------|
 * | 204 | Saved |
 * | 400 | Invalid body, or a `userId` in it |
 * | 401 | No session |
 * | 404 | `MANGA_NOT_FOUND` |
 */
import type { APIContext, APIRoute } from 'astro'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import { putMangaProgressRequestSchema } from '@user/schemas'
import type { MangaProgressEntry } from '@user/schemas'
import { mangaProgressService } from '@user/services/manga-progress'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { createErrorResponse } from '@shared/http/create-api-response-util'

const NO_STORE = { 'Cache-Control': 'private, no-store' }

/** `PUT` is the canonical verb; `POST` serves `navigator.sendBeacon`. */
export const PUT: APIRoute = withZodValidation(putMangaProgressRequestSchema)(
  async ({
    locals,
    validated,
  }: APIContext & { validated: { body: MangaProgressEntry } }) => {
    try {
      const userId = requireAuthSession(locals)
      await mangaProgressService.save(userId, validated.body)
      return new Response(null, { status: 204, headers: NO_STORE })
    } catch (error) {
      const { payload, headers } = createErrorResponse(error)
      return jsonResponse(payload, { ...headers, ...NO_STORE }, payload.status)
    }
  }
)

export const POST: APIRoute = PUT
