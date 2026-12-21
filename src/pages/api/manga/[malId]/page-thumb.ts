/**
 * Page thumbnail redirect for the "continue reading" cards.
 *
 * @module pages/api/manga/[malId]/page-thumb
 *
 * **Route:** `GET /api/manga/:malId/page-thumb?source=&chapter=&page=`
 *
 * **Authentication:** Public — nested under the `/api/manga` public prefix; it
 * carries no user data (the client sends the chapter and page it remembers).
 *
 * Signed page URLs expire after 6 h, so the card links here instead and each
 * load is redirected to a freshly signed light page image. Rate-limited in the
 * manga image bucket.
 *
 * @see {@link getMangaPageThumbSchema} — request validation schema
 * @see {@link mangaPageThumbService.resolve} — page or cover resolution
 */
import type { APIContext, APIRoute } from 'astro'
import { withZodValidation } from '@http/with-validation'
import { getMangaPageThumbSchema } from '@manga/schemas/manga-page-thumb-schema'
import { mangaPageThumbService } from '@manga/services/manga-page-thumb'
import type { ParsedChapterId } from '@manga/utils/manga-chapter-id'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { createErrorResponse } from '@shared/http/create-api-response-util'

type PageThumbContext = APIContext & {
  validated: {
    params: { malId: number }
    query: { source: string; chapter: ParsedChapterId; page: number }
  }
}

/**
 * Redirects to the signed light page image, or to the manga cover.
 *
 * @remarks
 * | Status | When |
 * |--------|------|
 * | 302 | Valid params: page or cover in `Location`, `private, max-age=300` |
 * | 400 | `malId`, `source`, `chapter` or `page` malformed |
 */
export const GET: APIRoute = withZodValidation(getMangaPageThumbSchema)(
  async ({ validated }: PageThumbContext) => {
    try {
      const location = await mangaPageThumbService.resolve(
        validated.params.malId,
        validated.query.chapter,
        validated.query.page
      )
      return new Response(null, {
        status: 302,
        headers: {
          Location: location,
          'Cache-Control': 'private, max-age=300',
        },
      })
    } catch (error) {
      const { payload, headers } = createErrorResponse(error)
      return jsonResponse(payload, headers, payload.status)
    }
  }
)
