/**
 * `POST /api/party-rooms/:code/version` — the version of the episode this
 * member's device plays, `{ uid, key, seconds, isReplacing? }` (204). The room
 * takes it as its reference when it may; see the version service.
 *
 * @module pages/api/party-rooms/[code]/version
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withZodValidation } from '@http/with-validation'
import { type PartyVersionBody, versionRequestSchema } from '@party/schemas'
import { partyVersionService } from '@party/services/version'
import { withNoContent } from '@/pages/api/party-rooms/_no-content'

export const POST: APIRoute = withZodValidation(versionRequestSchema)(
  withNoContent(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { params: { code: string }; body: PartyVersionBody }
    }) => {
      const userId = requireAuthSession(locals)
      const { params, body } = validated
      await partyVersionService.setVersion(userId, params.code, body)
    }
  )
)
