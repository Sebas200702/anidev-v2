/**
 * The answer of the phone to the code of a TV.
 *
 * @module pages/api/auth/device/decision
 *
 * **Route:** `POST /api/auth/device/decision` — accounts only, and only the
 * one that opened the code on `/link`.
 *
 * @see {@link deviceLinkService.decide}
 */
import type { APIContext, APIRoute } from 'astro'
import { type DeviceDecisionInput, deviceDecisionSchema } from '@auth/schemas'
import { assertBrowserRequest } from '@auth/services/anonymous'
import { deviceLinkService } from '@auth/services/device-link'
import { requireRealUser } from '@auth/utils/require-auth'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'

export const POST: APIRoute = withZodValidation(deviceDecisionSchema)(
  withErrorHandling(
    async ({
      request,
      locals,
      validated,
    }: APIContext & { validated: { body: DeviceDecisionInput } }) => {
      assertBrowserRequest(request)
      requireRealUser(locals)
      const { userCode, isApproved } = validated.body
      const isDone = await deviceLinkService.decide(
        userCode,
        isApproved,
        request.headers
      )
      return {
        data: { isDone },
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
