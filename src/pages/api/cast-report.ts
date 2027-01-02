/**
 * What the TV screen says about its own session, to know why one closed.
 *
 * @module pages/api/cast-report
 *
 * **Route:** `POST /api/cast-report` — sent by `/cast/receiver` with
 * `navigator.sendBeacon`.
 *
 * **Authentication:** public; a TV has no session. The `rl:cast-report:<ip>`
 * bucket bounds it. Nothing is stored: each report becomes one log line.
 *
 * | Status | When |
 * |--------|------|
 * | 204 | Report logged |
 * | 400 | Invalid body |
 * | 429 | Rate limited (middleware) |
 */
import { withZodValidation } from '@http/with-validation'
import { logger } from '@utils/logger-util'
import type { APIRoute } from 'astro'
import { z } from 'zod'

const MAX_AGENT_LENGTH = 200
const word = z.string().max(40)
const seconds = z.number().min(0).max(10_000_000)

const castReportSchema = z.object({
  body: z.object({
    session: word,
    kind: z.enum(['started', 'sender-left', 'media-error', 'closed', 'killed']),
    uptime: seconds,
    state: word.optional(),
    position: seconds.optional(),
    sincePlaying: seconds.optional(),
    reason: word.optional(),
  }),
})

export const POST: APIRoute = withZodValidation(castReportSchema)(async ({
  request,
  validated,
}) => {
  const device = (request.headers.get('user-agent') ?? '').slice(
    0,
    MAX_AGENT_LENGTH
  )
  logger.info({ cast: { ...validated.body, device } }, 'Cast receiver report')
  return new Response(null, { status: 204 })
})
