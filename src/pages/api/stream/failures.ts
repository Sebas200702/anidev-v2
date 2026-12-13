/**
 * Playback failure report endpoint.
 *
 * @module pages/api/stream/failures
 *
 * **Route:** `POST /api/stream/failures` with `{ sourceId, expiry, hmac }` —
 * the three parts of the signed stream URL the player was given. Sent with
 * `navigator.sendBeacon` (JSON `Blob`) or `fetch({ keepalive: true })`.
 *
 * **Authentication:** public, but only a source the server emitted can be
 * reported: the HMAC over `sourceId|expiry` must verify and not be expired.
 * One call performs at most one `INCR`, and only the first report per
 * IP and source in a 30 min window counts; the `rl:stream-fail:<ip>` bucket bounds it.
 *
 * | Status | When |
 * |--------|------|
 * | 204 | Failure recorded |
 * | 400 | Invalid body |
 * | 403 | Bad or expired signature |
 * | 404 | `STREAM_NOT_CONFIGURED` / source row gone |
 * | 429 | Rate limited (middleware) |
 */
import { getClientIpFromHeaders } from '@http/client-ip'
import { withZodValidation } from '@http/with-validation'
import { ErrorCodes } from '@shared/errors/codes'
import { DomainError } from '@shared/errors/app-error'
import { createErrorResponse } from '@shared/http/create-api-response-util'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { SOURCE_REF_PATTERN } from '../../../domains/streaming/source-ref'
import { verifyStreamSignature } from '../../../domains/streaming/signing'
import { recordReportedFailure } from '../../../domains/streaming/services/source-health'
import { z } from 'zod'
import type { APIRoute } from 'astro'

const failureReportSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z.object({}).optional().default({}),
  body: z
    .object({
      sourceId: z.string().regex(SOURCE_REF_PATTERN),
      expiry: z.string().regex(/^\d{1,15}$/),
      hmac: z.string().regex(/^[0-9a-f]{64}$/),
    })
    .strict(),
})

export const POST: APIRoute = withZodValidation(failureReportSchema)(
  async ({ validated, request }) => {
    const { sourceId, expiry, hmac } = validated.body
    try {
      verifyStreamSignature(sourceId, expiry, hmac)
      await recordReportedFailure(
        sourceId,
        getClientIpFromHeaders(request.headers)
      )
      return new Response(null, { status: 204 })
    } catch (error) {
      const { payload, headers } = createErrorResponse(error)
      const isBadSignature =
        error instanceof DomainError &&
        error.code === ErrorCodes.SIGNATURE_INVALID
      return jsonResponse(
        isBadSignature ? { ...payload, status: 403 } : payload,
        headers
      )
    }
  }
)
