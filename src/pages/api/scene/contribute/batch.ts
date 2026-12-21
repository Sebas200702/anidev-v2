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
 * | 400 | Invalid body (formats, ordering, density, range, sizes, bad JSON) |
 * | 413 | Body over 256 KiB (read bounded, so chunked bodies are capped too) |
 * | 401 | Feature off, bad/expired token, IP mismatch, flagged IP |
 * | 409 | Range not wanted, token already used for that `startMs`, or that minute of the episode is already pending |
 * | 429 | `rl:scene-batch:<ip>` (middleware), or 30 queued entries per IP hash per 6 h |
 * | 503 | The queue write failed (nothing kept; the keys are released) |
 *
 * `navigator.sendBeacon` works: a `Blob` typed `application/json` is a
 * same-origin JSON POST, and Astro's `checkOrigin` only inspects form content
 * types. Never cached.
 */
import { getClientIpFromHeaders } from '@http/client-ip'
import { readBoundedBytes } from '@shared/http/read-bounded-bytes'
import { ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { requestTooLarge } from '@shared/errors/request-errors'
import { sceneBatchBodySchema } from '@search/schemas/scene-crowd-schema'
import { submitBatch } from '@search/services/scene-crowd/batch'
import { MAX_BATCH_BODY_BYTES } from '@search/services/scene-crowd/constants'
import { respond } from './respond'
import type { APIRoute } from 'astro'

const invalid = (issues: unknown) =>
  new ValidationError(ErrorCodes.VALIDATION_ERROR, 'Invalid request', {
    issues,
  })

/** Reads at most 256 KiB, then parses and validates the batch body. */
const readBatch = async (request: Request) => {
  const length = Number(request.headers.get('content-length') ?? 0)
  if (length > MAX_BATCH_BODY_BYTES) throw requestTooLarge(MAX_BATCH_BODY_BYTES)
  const bytes = await readBoundedBytes(request, MAX_BATCH_BODY_BYTES)
  let json: unknown
  try {
    json = JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    throw invalid([
      { path: ['body'], message: 'Request body is not valid JSON' },
    ])
  }
  const parsed = sceneBatchBodySchema.safeParse(json)
  if (!parsed.success) throw invalid(parsed.error.issues)
  return parsed.data
}

/** Queues a batch of frame hashes for server-side spot-check verification. */
export const POST: APIRoute = ({ request }) =>
  respond(async () => {
    const body = await readBatch(request)
    await submitBatch(body, getClientIpFromHeaders(request.headers))
    return { data: { queued: true }, status: 202 }
  })
