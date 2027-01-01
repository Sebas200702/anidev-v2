/**
 * The question a TV repeats while its code waits for an answer.
 *
 * @module pages/api/auth/device/session
 *
 * **Route:** `POST /api/auth/device/session` — public, same-origin browsers
 * only. Answers `{ status }`, with the session cookies once approved.
 *
 * @see {@link deviceLinkService.redeem}
 */
import type { APIContext, APIRoute } from 'astro'
import { type DeviceSessionInput, deviceSessionSchema } from '@auth/schemas'
import { assertBrowserRequest } from '@auth/services/anonymous'
import { deviceLinkService } from '@auth/services/device-link'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'

export const POST: APIRoute = withZodValidation(deviceSessionSchema)(
  withErrorHandling(
    async ({
      request,
      validated,
    }: APIContext & { validated: { body: DeviceSessionInput } }) => {
      assertBrowserRequest(request)
      const { status, headers = new Headers() } =
        await deviceLinkService.redeem(
          validated.body.deviceCode,
          request.headers
        )
      headers.set('Cache-Control', 'private, no-store')
      return { data: { status }, status: 200, meta: {}, headers }
    }
  )
)
