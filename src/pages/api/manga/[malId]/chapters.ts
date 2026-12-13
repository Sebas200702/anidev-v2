/**
 * Manga chapter list and hydration polling endpoint.
 *
 * @module pages/api/manga/[malId]/chapters
 *
 * **Route:** `GET /api/manga/:malId/chapters?lang=`
 *
 * **Authentication:** Public — nested under the `/api/manga` public prefix.
 *
 * Returns the stored chapters of one language (default: the language with the
 * most chapters), the languages available and a `pending` flag that stays
 * `true` while chapters are still being found. When the manga (or the asked
 * language) has no stored chapters it starts a resolve for it, deduped and
 * cooldown-gated per manga and language, and answers `pending` at once; the
 * client polls.
 *
 * @see {@link getMangaChaptersSchema} — request validation schema
 * @see {@link mangaChaptersResponseSchema} — response validation schema
 * @see {@link mangaChaptersService.list} — chapter list service
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  getMangaChaptersSchema,
  mangaChaptersResponseSchema,
} from '@manga/schemas/manga-chapters-schema'
import { mangaChaptersService } from '@manga/services/manga-chapters'
import { mangaResolveService } from '@manga/services/manga-resolve'

type ChaptersContext = APIContext & {
  validated: { params: { malId: number }; query: { lang?: string } }
}

/**
 * Returns the chapters of one manga in one language.
 *
 * @remarks
 * **Success — `200 OK`:** `data: { chapters, languages, pending }`, with
 * `Cache-Control: no-store` so polling sees fresh hydration.
 *
 * **Errors**
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | `malId` not an integer or `lang` malformed |
 * | 503 | `DB_ERROR` | Database unavailable |
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/manga/13/chapters?lang=es-419"
 * ```
 */
export const GET: APIRoute = withZodValidation(getMangaChaptersSchema)(
  withErrorHandling(
    async ({ validated }: ChaptersContext) => {
      const { malId } = validated.params
      const { lang } = validated.query
      const stored = await mangaChaptersService.list(malId, lang)
      return {
        data: await mangaResolveService.ensureChapters(malId, stored, lang),
        status: 200,
        headers: new Headers({ 'Cache-Control': 'no-store' }),
      }
    },
    { responseSchema: mangaChaptersResponseSchema }
  )
)
