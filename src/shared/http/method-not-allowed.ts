/**
 * JSON `405 Method Not Allowed` for API routes.
 *
 * @module shared/http/method-not-allowed
 * @remarks
 * Astro answers a verb a route does not export with the HTML 404 page. Export
 * the result as `ALL`: explicit verb handlers win over it, so it only catches
 * the unsupported ones.
 */
import type { APIRoute } from 'astro'
import { jsonResponse } from './api-response-serialize-util'

/**
 * Builds an `ALL` handler that rejects every other verb.
 *
 * @param allowed - Verbs the route supports (sent in the `Allow` header)
 * @example
 * export const ALL = methodNotAllowed(['GET', 'DELETE'])
 */
export const methodNotAllowed =
  (allowed: readonly string[]): APIRoute =>
  ({ request }) =>
    jsonResponse(
      {
        data: null,
        status: 405,
        error: `Method ${request.method} is not allowed on this route`,
        code: 'METHOD_NOT_ALLOWED',
        meta: { allowed },
      },
      { Allow: allowed.join(', ') }
    )
