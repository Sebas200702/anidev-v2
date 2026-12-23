/**
 * `/api/party-rooms/:code/members/:userId` — host only, never on the host.
 *
 * - `PATCH { role: 'dj' | 'listener' }` changes the role and drops the person's
 *   own permission changes; `PATCH { overrides }` replaces those changes;
 *   `PATCH { canChat }` lets them write in the chat or mutes them (204).
 * - `DELETE` takes the person out; they cannot come back to this room (204).
 *
 * @module pages/api/party-rooms/[code]/members/[userId]
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withZodValidation } from '@http/with-validation'
import {
  type UpdatePartyMemberBody,
  partyMemberRequestSchema,
  updatePartyMemberRequestSchema,
} from '@party/schemas'
import { partyMemberService } from '@party/services/member'
import { withNoContent } from '@/pages/api/party-rooms/_no-content'

interface MemberParams {
  code: string
  userId: string
}

export const PATCH: APIRoute = withZodValidation(
  updatePartyMemberRequestSchema
)(
  withNoContent(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { params: MemberParams; body: UpdatePartyMemberBody }
    }) => {
      const actorId = requireAuthSession(locals)
      const { code, userId } = validated.params
      await partyMemberService.update(actorId, code, userId, validated.body)
    }
  )
)

export const DELETE: APIRoute = withZodValidation(partyMemberRequestSchema)(
  withNoContent(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { params: MemberParams } }) => {
      const actorId = requireAuthSession(locals)
      const { code, userId } = validated.params
      await partyMemberService.remove(actorId, code, userId)
    }
  )
)
