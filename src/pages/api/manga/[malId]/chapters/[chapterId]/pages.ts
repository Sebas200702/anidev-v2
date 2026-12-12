/**
 * Manga chapter pages endpoint.
 *
 * @module pages/api/manga/[malId]/chapters/[chapterId]/pages
 *
 * **Route:** `GET /api/manga/:malId/chapters/:chapterId/pages`
 *
 * **Authentication:** Public — nested under the `/api/manga` public prefix.
 *
 * Resolves the pages of one chapter on demand through the provider service,
 * falling through the chapter's providers silently. Each page is a signed
 * same-origin URL served by `/api/manga/image/:token`; provider URLs never
 * reach the client. An unresolvable chapter answers `200` with `pages: []`
 * (never an error), so the reader degrades without any error UI.
 *
 * @see {@link getMangaPagesSchema} — request validation schema
 * @see {@link mangaPagesResponseSchema} — response validation schema
 * @see {@link mangaPagesService.getPages} — page resolver
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  getMangaPagesSchema,
  mangaPagesResponseSchema,
} from '@manga/schemas/manga-chapters-schema'
import { mangaPagesService } from '@manga/services/manga-pages'

type PagesContext = APIContext & {
  validated: { params: { malId: number; chapterId: number } }
}

/**
 * Returns the signed page URLs of one chapter.
 *
 * @remarks
 * **Success — `200 OK`:** `data: { chapter, provider, pages }` with
 * `Cache-Control: no-store` (the page URLs are signed and expire).
 *
 * **Errors**
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | `malId` or `chapterId` not an integer |
 * | 404 | `STREAM_NOT_CONFIGURED` | `STREAM_SIGNING_SECRET` is not set |
 * | 503 | `DB_ERROR` | Database unavailable |
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/manga/13/chapters/42/pages"
 * ```
 */
export const GET: APIRoute = withZodValidation(getMangaPagesSchema)(
  withErrorHandling(
    async ({ validated }: PagesContext) => {
      const { malId, chapterId } = validated.params
      return {
        data: await mangaPagesService.getPages(malId, chapterId),
        status: 200,
        headers: new Headers({ 'Cache-Control': 'no-store' }),
      }
    },
    { responseSchema: mangaPagesResponseSchema }
  )
)
