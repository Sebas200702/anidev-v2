/**
 * `204 No Content` wrapper for playlist deletions.
 *
 * @module pages/api/user/playlists/_no-content
 * @remarks
 * `withErrorHandling` always serializes a JSON envelope, which a 204 cannot
 * carry; this wrapper returns an empty 204 on success and the standard error
 * envelope (via {@link createErrorResponse}) on failure.
 */
import type { APIContext } from 'astro'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { createErrorResponse } from '@shared/http/create-api-response-util'

export const withNoContent =
  <TContext extends APIContext>(
    handler: (context: TContext) => Promise<void>
  ) =>
  async (context: TContext): Promise<Response> => {
    try {
      await handler(context)
      return new Response(null, {
        status: 204,
        headers: { 'Cache-Control': 'private, no-store' },
      })
    } catch (error) {
      const { payload, headers } = createErrorResponse(error)
      return jsonResponse(
        payload,
        { ...headers, 'Cache-Control': 'private, no-store' },
        payload.status
      )
    }
  }
