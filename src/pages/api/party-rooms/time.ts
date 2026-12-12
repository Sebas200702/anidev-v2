/**
 * `GET /api/party-rooms/time` — the server wall clock, for NTP-style offset and
 * round-trip estimation by the player (`serverTime` in epoch milliseconds).
 *
 * @module pages/api/party-rooms/time
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'

export const GET: APIRoute = withErrorHandling(
  async ({ locals }: APIContext) => {
    requireAuthSession(locals)
    return {
      data: { serverTime: Date.now() },
      status: 200,
      meta: {},
      headers: new Headers({ 'Cache-Control': 'no-store' }),
    }
  }
)
