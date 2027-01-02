/**
 * A code that signs a TV in.
 *
 * @module pages/api/auth/device/code
 *
 * **Route:** `POST /api/auth/device/code` — public, same-origin browsers only.
 *
 * @see {@link deviceLinkService.start}
 */
import type { APIContext, APIRoute } from 'astro'
import { assertBrowserRequest } from '@auth/services/anonymous'
import { deviceLinkService } from '@auth/services/device-link'
import { withErrorHandling } from '@http/with-error-handling'

export const POST: APIRoute = withErrorHandling(
  async ({ request }: APIContext) => {
    assertBrowserRequest(request)
    return {
      data: await deviceLinkService.start(request.headers.get('user-agent')),
      status: 200,
      meta: {},
      headers: new Headers({ 'Cache-Control': 'private, no-store' }),
    }
  }
)
