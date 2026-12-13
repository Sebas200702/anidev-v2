/**
 * `204 No Content` wrapper for party room commands with no payload.
 *
 * @module pages/api/party-rooms/_no-content
 * @remarks
 * `withErrorHandling` always serializes a JSON envelope, which a 204 cannot
 * carry; this wrapper returns an empty 204 on success and the standard error
 * envelope on failure.
 */
import type { APIContext } from 'astro'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { createErrorResponse } from '@shared/http/create-api-response-util'

const NO_STORE = { 'Cache-Control': 'private, no-store' }

export const withNoContent =
  <TContext extends APIContext>(
    handler: (context: TContext) => Promise<void>
  ) =>
  async (context: TContext): Promise<Response> => {
    try {
      await handler(context)
      return new Response(null, { status: 204, headers: NO_STORE })
    } catch (error) {
      const { payload, headers } = createErrorResponse(error)
      return jsonResponse(payload, { ...headers, ...NO_STORE }, payload.status)
    }
  }
