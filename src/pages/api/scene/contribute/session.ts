/**
 * Crowd scene contribution session (S29).
 *
 * @module pages/api/scene/contribute/session
 *
 * **Route:** `POST /api/scene/contribute/session` with
 * `{ animeId, episode, sourceId, durationMs, device? }`.
 *
 * No login. Answers `200 { data: { token, wanted, fps, expiresAt } }`;
 * `token` is `null` (and `wanted` empty) when the feature is off, the IP is
 * flagged, or nothing is wanted. `400` invalid body, `429` rate limited
 * (`rl:scene-session:<ip>`, 30/min, applied by the middleware). Never cached.
 */
import { withZodValidation } from '@http/with-validation'
import { getClientIpFromHeaders } from '@http/client-ip'
import { sceneSessionRequestSchema } from '@search/schemas/scene-crowd-schema'
import { createSession } from '@search/services/scene-crowd/session'
import { respond } from './respond'
import type { SceneSessionBody } from '@search/schemas/scene-crowd-schema'
import type { APIContext, APIRoute } from 'astro'

/** Hands out the wanted ranges and a signed token for one episode. */
export const POST: APIRoute = withZodValidation(sceneSessionRequestSchema)(
  (context: APIContext & { validated: { body: SceneSessionBody } }) =>
    respond(async () => ({
      data: await createSession(
        context.validated.body,
        getClientIpFromHeaders(context.request.headers)
      ),
      status: 200,
    }))
)
