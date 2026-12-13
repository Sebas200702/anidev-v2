/**
 * `GET /api/party-rooms/:code/members` — members with their role. Members only.
 *
 * @module pages/api/party-rooms/[code]/members
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { partyRoomRequestSchema } from '@party/schemas'
import { partyRoomService } from '@party/services/room'

export const GET: APIRoute = withZodValidation(partyRoomRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { params: { code: string } } }) => {
      const userId = requireAuthSession(locals)
      const members = await partyRoomService.listMembers(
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
