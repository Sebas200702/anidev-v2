/**
 * Next chapter of a manga chapter.
 *
 * @module pages/api/manga/[malId]/chapters/[chapterId]/next
 *
 * **Route:** `GET /api/manga/:malId/chapters/:chapterId/next`
 *
 * **Authentication:** Public — nested under the `/api/manga` public prefix.
 *
 * Answers the chapter that follows a stored one in the same language, by
 * number when it has no source there (the home "continue" shelf uses it once a chapter is finished).
 * A numbered id (`n12`) has no stored language, so it has no next chapter.
 *
 * @see {@link getMangaNextChapterSchema} — request validation schema
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  getMangaNextChapterSchema,
  mangaNextChapterResponseSchema,
} from '@manga/schemas/manga-chapters-schema'
import { mangaChaptersService } from '@manga/services/manga-chapters'
import type { ParsedChapterId } from '@manga/utils/manga-chapter-id'

type NextContext = APIContext & {
  validated: { params: { malId: number; chapterId: ParsedChapterId } }
}

/**
 * Returns the next chapter.
 *
 * @remarks
 * **Success — `200 OK`:** `data: { id, number }`, or `data: null` after the
 * last chapter, with `Cache-Control: no-store` (chapters hydrate over time).
 *
 * **Errors:** `400 VALIDATION_ERROR` for a malformed id, `503 DB_ERROR`.
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/manga/13/chapters/42/next"
 * ```
 */
export const GET: APIRoute = withZodValidation(getMangaNextChapterSchema)(
  withErrorHandling(
    async ({ validated }: NextContext) => {
      const { malId, chapterId } = validated.params
      return {
        data:
          chapterId.kind === 'stored'
            ? await mangaChaptersService.next(malId, chapterId.id)
            : null,
        status: 200,
        headers: new Headers({ 'Cache-Control': 'no-store' }),
      }
    },
    { responseSchema: mangaNextChapterResponseSchema }
  )
)
