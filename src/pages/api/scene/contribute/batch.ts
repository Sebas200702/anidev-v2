/**
 * Crowd scene contribution batch (S29).
 *
 * @module pages/api/scene/contribute/batch
 *
 * **Route:** `POST /api/scene/contribute/batch` with
 * `{ token, startMs, endMs, frames: [{ t, p, d }] }`.
 *
 * | Status | When |
 * |--------|------|
 * | 202 | Queued for verification (`{ queued: true }`) |
 * | 400 | Invalid body (formats, ordering, density, range, sizes, > 256 KiB) |
 * | 401 | Feature off, bad/expired token, IP mismatch, flagged IP |
 * | 409 | Range not wanted, or the token already used for that `startMs` |
 * | 429 | `rl:scene-batch:<ip>` (20/min, applied by the middleware) |
 *
 * `navigator.sendBeacon` works: a `Blob` typed `application/json` is a
 * same-origin JSON POST, and Astro's `checkOrigin` only inspects form content
 * types. Never cached.
 */
import { withZodValidation } from '@http/with-validation'
import { getClientIpFromHeaders } from '@http/client-ip'
import { ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { sceneBatchRequestSchema } from '@search/schemas/scene-crowd-schema'
import { submitBatch } from '@search/services/scene-crowd/batch'
import { MAX_BATCH_BODY_BYTES } from '@search/services/scene-crowd/constants'
import { respond } from './respond'
import type { SceneBatchBody } from '@search/schemas/scene-crowd-schema'
import type { APIContext, APIRoute } from 'astro'

const validated = withZodValidation(sceneBatchRequestSchema)(
  (context: APIContext & { validated: { body: SceneBatchBody } }) =>
    respond(async () => {
      await submitBatch(
        context.validated.body,
        getClientIpFromHeaders(context.request.headers)
      )
      return { data: { queued: true }, status: 202 }
    })
)

/** Queues a batch of frame hashes for server-side spot-check verification. */
export const POST: APIRoute = (context) => {
  const length = Number(context.request.headers.get('content-length') ?? 0)
  if (length > MAX_BATCH_BODY_BYTES) {
    return respond(async () => {
      throw new ValidationError(ErrorCodes.VALIDATION_ERROR, 'Body too large')
    })
  }
  return validated(context)
}
