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
import { mangaFullService } from '@manga/services/manga-full'
import { mangaPagesService } from '@manga/services/manga-pages'
import type { ParsedChapterId } from '@manga/utils/manga-chapter-id'
import { resolveChapterNumber } from '@manga/utils/resolve-chapter-number'
import { toRefreshTarget } from '@manga/utils/resolve-manga-page'

type PagesContext = APIContext & {
  validated: {
    params: { malId: number; chapterId: ParsedChapterId }
    query: { lang?: string; provider?: string }
  }
}

/** Finds a source for a chapter the catalog knows only by its number. */
const findNumbered = async (
  malId: number,
  number: number,
  language?: string
): Promise<number | undefined> => {
  const { value } = await mangaFullService.getMangaFullByMalId(malId)
  const target = toRefreshTarget(value)
  return resolveChapterNumber({ target, number, language })
}

/**
 * Returns the signed page URLs of one chapter.
 *
 * @remarks
 * **Success — `200 OK`:** `data: { chapter, provider, pages }` with
 * `Cache-Control: no-store` (the page URLs are signed and expire). A numbered
 * id (`n12`) waits for the providers when no source is stored yet; `chapter` is
 * absent and `pages` empty when none has it.
 *
 * **Errors**
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | `malId` or `chapterId` malformed |
 * | 404 | `MANGA_NOT_FOUND` | Numbered id of an unknown manga |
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
      const id =
        chapterId.kind === 'stored'
          ? chapterId.id
          : await findNumbered(malId, chapterId.number, validated.query.lang)
      return {
        data:
          id === undefined
            ? { provider: null, pages: [] }
            : await mangaPagesService.getPages(
                malId,
                id,
                validated.query.provider
              ),
        status: 200,
        headers: new Headers({ 'Cache-Control': 'no-store' }),
      }
    },
    { responseSchema: mangaPagesResponseSchema }
  )
)
