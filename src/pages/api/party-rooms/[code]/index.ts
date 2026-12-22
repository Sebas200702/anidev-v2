/**
 * `GET /api/party-rooms/:code` — the room from its door: name, access, who is
 * inside, what plays and the caller's `viewer: { role, isRemoved }`.
 * `PATCH { rolePermissions: { dj?, listener? } }` — what each role may do (host only).
 *
 * @module pages/api/party-rooms/[code]
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  partyRoomRequestSchema,
  updatePartyRoomRequestSchema,
} from '@party/schemas'
import { partyRoomService } from '@party/services/room'
import type { PartyRolePermissions } from '@party/types'

export const GET: APIRoute = withZodValidation(partyRoomRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { params: { code: string } } }) => {
      const userId = requireAuthSession(locals)
      const room = await partyRoomService.get(validated.params.code, userId)
      return {
        data: room,
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)

export const PATCH: APIRoute = withZodValidation(updatePartyRoomRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: {
        params: { code: string }
        body: { rolePermissions: Partial<PartyRolePermissions> }
      }
    }) => {
      const userId = requireAuthSession(locals)
      const data = await partyRoomService.setRolePermissions(
        userId,
        validated.params.code,
        validated.body.rolePermissions
      )
      return {
        data,
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
