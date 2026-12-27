/**
 * The gate of every review route.
 *
 * @module domains/news/middleware/editor-route/middleware
 * @remarks
 * Whoever is not an editor gets the not-found page, before the path, the body
 * or any draft is read. Mutations are JSON `POST`/`PUT` with the session
 * cookie, under the site's origin checks.
 */
import { withErrorHandling } from '@http/with-error-handling'
import {
  createRateLimitedResponse,
  enforceRateLimit,
  NEWS_AI_RATE_LIMIT,
} from '@middleware/rate-limit'
import { editorIdOf } from '@news/policies/editor'
import type { ReviewResult } from '@news/services/review'
import { STATUS_BY_REASON } from './status'
import type { APIContext, APIRoute } from 'astro'
import type { ZodType } from 'zod'
import { withZodValidation } from '@http/with-validation'

interface Options<T> {
  schema: ZodType<T>
  /** Calls a model, so it spends the editor's AI budget. */
  isAi?: (context: APIContext) => boolean
  run: (input: T, editorId: string) => Promise<ReviewResult>
}

const hide = (response: Response): Response => {
  const headers = new Headers(response.headers)
  headers.set('Cache-Control', 'private, no-store')
  headers.set('X-Robots-Tag', 'noindex')
  return new Response(response.body, { status: response.status, headers })
}

export const editorRoute =
  <T>({ schema, isAi, run }: Options<T>): APIRoute =>
  async (context) => {
    const editorId = editorIdOf(context.locals)
    // `editor-gate` already answered visitors; this route still checks.
    if (!editorId) return new Response(null, { status: 404 })
    if (isAi?.(context)) {
      const budget = await enforceRateLimit(
        [`rl:news-ai:${editorId}`],
        NEWS_AI_RATE_LIMIT
      )
      if (!budget.allowed) {
        return hide(createRateLimitedResponse(budget.retryAfter))
      }
    }
    // The context is passed on whole: spreading it would read Astro's getters.
    const handle = withZodValidation(schema)((valid) =>
      withErrorHandling(async () => {
        const result = await run(valid.validated, editorId)
        const status = result.ok ? 200 : STATUS_BY_REASON[result.reason]
        return { data: result, status }
      })(valid)
    )
    return hide(await handle(context))
  }
