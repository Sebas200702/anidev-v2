/**
 * Astro API route wrapper that converts handler results into standardized JSON responses.
 *
 * @module shared/http/with-error-handling
 * @remarks
 * **Request flow**
 * 1. Astro invokes the wrapped handler with {@link APIContext}.
 * 2. Handler runs inside `try/catch` and returns a {@link HandlerResult} (data, optional status/meta/headers).
 * 3. On success: {@link createSuccessResponse} → {@link jsonResponse} with `Content-Type: application/json`.
 * 4. Optional `result.headers` (e.g. auth cookies) are merged via {@link mergeResponseHeaders}.
 * 5. On throw: {@link createErrorResponse} maps the error (status + message + meta) → {@link jsonResponse}.
 * 6. The wrapper never re-throws — Astro always receives a `Response`.
 *
 * **Success envelope**
 * `{ data, status, meta }` — see {@link ApiEnvelope}.
 *
 * **Error envelope** (from {@link createErrorResponse})
 * `{ data: null, status, error, meta }` with HTTP status 400, 401, 403, 404, or 500 per {@link mapErrorToHttp}.
 *
 * Compose with {@link withZodValidation} by nesting: validation middleware should run first so invalid
 * input never reaches the business handler.
 *
 * @see {@link createSuccessResponse}
 * @see {@link createErrorResponse}
 * @see {@link withZodValidation}
 */

import type { APIContext } from 'astro'
import {
  createErrorResponse,
  createSuccessResponse,
} from '@shared/http/create-api-response-util'
import {
  jsonResponse,
  mergeResponseHeaders,
} from '@shared/http/api-response-serialize-util'
import type {
  RouteHandler,
  WithErrorHandlingOptions,
} from './with-error-handling-types'
import { ResponseValidationError } from '@shared/errors/app-error'
import { toLoggableError } from '@shared/errors/error-http-maps'
import { logger } from '@utils/logger-util'

/**
 * Log level of a handled error by HTTP status.
 *
 * @remarks
 * 5xx stay `error` (something broke on our side). 401/403/404 are routine
 * client outcomes (anonymous calls, probes, stale links) and go to `debug` so
 * they do not flood production logs; every other 4xx is `info`.
 */
const logLevelFor = (status: number): 'error' | 'info' | 'debug' => {
  if (status >= 500) return 'error'
  return status === 401 || status === 403 || status === 404 ? 'debug' : 'info'
}

/**
 * Wraps an Astro API handler with standardized success and error JSON envelopes.
 *
 * @param handler - Route logic returning {@link HandlerResult}; may throw {@link BaseError} subclasses
 * @returns Astro-compatible `APIRoute` that always resolves to a `Response` (never throws to the framework)
 *
 * @remarks
 * **Error responses**
 * All thrown values pass through {@link mapErrorToHttp}. Clients receive the envelope shape with
 * appropriate status (e.g. 404 for `ANIME_NOT_FOUND`, 500 for {@link InfraError} with generic message).
 *
 * @example
 * ```typescript
 * export const GET = withErrorHandling(async () => {
 *   const anime = await animeService.getById(1)
 *   return { data: anime, status: 200 }
 * })
 * ```
 *
 * @see {@link HandlerResult}
 */
export const withErrorHandling = <TContext extends APIContext>(
  handler: RouteHandler<TContext>,
  options?: WithErrorHandlingOptions
): ((context: TContext) => Promise<Response>) => {
  return async (context: TContext) => {
    try {
      const result = await handler(context)
      const payload = createSuccessResponse(
        result.data,
        result.status ?? 200,
        result.meta ?? {}
      )

      if (options?.responseSchema) {
        const validation = options.responseSchema.safeParse(payload)
        if (!validation.success) {
          throw new ResponseValidationError(validation.error.issues)
        }
      }

      const response = jsonResponse(payload, undefined, payload.status)

      if (result.headers) {
        mergeResponseHeaders(response.headers, result.headers)
      }

      return response
    } catch (error) {
      const { payload, headers } = createErrorResponse(error)
      const level = logLevelFor(payload.status)
      logger[level](
        {
          err: toLoggableError(error),
          status: payload.status,
          code: payload.code,
          requestId: (
            context as APIContext & { locals?: { requestId?: string } }
          ).locals?.requestId,
        },
        'Error in API route'
      )
      return jsonResponse(payload, headers, payload.status)
    }
  }
}
