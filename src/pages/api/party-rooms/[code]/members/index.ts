/**
 * `GET /api/party-rooms/:code/members` — members with their name, picture, role and
 * permission changes. Members only.
 *
 * @module pages/api/party-rooms/[code]/members
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { partyRoomRequestSchema } from '@party/schemas'
import { partyMemberService } from '@party/services/member'

export const GET: APIRoute = withZodValidation(partyRoomRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { params: { code: string } } }) => {
      const userId = requireAuthSession(locals)
      const members = await partyMemberService.list(
        userId,
        validated.params.code
      )
      return {
        data: members,
        status: 200,
        meta: { count: members.length },
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
