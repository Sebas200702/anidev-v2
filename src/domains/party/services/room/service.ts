/**
 * Party room use cases.
 *
 * @module domains/party/services/room/service
 * @remarks
 * Rooms are addressed by their public `code`. Authorization failures surface as
 * `authForbidden` (403), unknown rooms as 404 and closed rooms as 409.
 * Membership events are broadcast best-effort after the change is committed.
 */
import { partyMemberNotFound, partyRoomNotFound } from '@party/errors'
import { partyRoomPolicies } from '@party/policies/room'
import { memberRepository } from '@party/repositories/member'
import { roomRepository } from '@party/repositories/room'
import {
  hashRoomPassword,
  verifyRoomPassword,
} from '@party/utils/room-password'
import { authForbidden } from '@shared/errors/auth-errors'
import {
  requireAction,
  requireMemberRole,
  resolveActiveRoom,
  resolveRoom,
  toPublicRoom,
} from './access'
import { ensurePartySweeper } from '@party/services/sweeper'
import { broadcast } from './broadcast'
import { clearLiveState, touchLiveState } from './live-state'
import type { CreateRoomInput } from './types'
import { buildInitialEvents } from './snapshot'

export const partyRoomService = {
  async create(ownerId: string, input: CreateRoomInput) {
    ensurePartySweeper()
    const { name, accessType, password } = input
    const passwordHash = password ? await hashRoomPassword(password) : undefined
    return roomRepository.create({ ownerId, name, accessType, passwordHash })
  },

  list(limit: number) {
    ensurePartySweeper()
    return roomRepository.listPublicActive(limit)
  },

  async get(code: string) {
    const room = await roomRepository.findPublicByCode(code)
    if (!room) throw partyRoomNotFound(code)
    return room
  },

  async join(userId: string, code: string, password?: string) {
    ensurePartySweeper()
    const room = await resolveActiveRoom(code)
    if (partyRoomPolicies.requiresPassword(room)) {
      const isMember = !!(await memberRepository.findRole(room.id, userId))
      const isValid =
        !!password &&
        !!room.passwordHash &&
        (await verifyRoomPassword(password, room.passwordHash))
      if (!isMember && !isValid) {
        throw authForbidden({ reason: 'invalid_room_password' })
      }
    }

    const { role, isNew } = await memberRepository.join(room.id, userId)
    if (isNew) {
      await broadcast(code, {
        type: 'members',
        data: { action: 'joined', userId, role },
      })
    }
    return { room: toPublicRoom(room), role }
  },

  async leave(userId: string, code: string) {
    const room = await resolveRoom(code)
    const result = await memberRepository.leave(room.id, userId)
    if (!result.wasMember) return

    await broadcast(code, {
      type: 'members',
      data: { action: 'left', userId, newHostId: result.newHostId },
    })
    if (result.isClosed) {
      await clearLiveState(code)
      await broadcast(code, { type: 'closed', data: { reason: 'empty' } })
    }
  },

  async heartbeat(userId: string, code: string) {
    const room = await resolveActiveRoom(code)
    const isMember = await memberRepository.touch(room.id, userId)
    if (!isMember) throw authForbidden({ reason: 'not_a_member' })
    await touchLiveState(code)
  },

  async setRole(
    actorId: string,
    code: string,
    targetId: string,
    role: 'dj' | 'listener'
  ) {
    const room = await resolveActiveRoom(code)
    await requireAction(room.id, actorId, 'changeRoles')

    const targetRole = await memberRepository.findRole(room.id, targetId)
    if (!targetRole) throw partyMemberNotFound(code, targetId)
    if (targetRole === 'host') {
      throw authForbidden({ reason: 'host_role_is_fixed' })
    }
    if (!(await memberRepository.setRole(room.id, targetId, role))) {
      throw partyMemberNotFound(code, targetId)
    }
    await broadcast(code, {
      type: 'members',
      data: { action: 'role', userId: targetId, role },
    })
  },

  async close(userId: string, code: string) {
    const room = await resolveActiveRoom(code)
    await requireAction(room.id, userId, 'closeRoom')

    if (!(await memberRepository.closeRoom(room.id))) return
    await clearLiveState(code)
    await broadcast(code, { type: 'closed', data: { reason: 'host' } })
  },

  async listMembers(userId: string, code: string) {
    const room = await resolveRoom(code)
    await requireMemberRole(room.id, userId)
    return memberRepository.list(room.id)
  },

  /**
   * Authorizes an SSE subscription (members only, active rooms) and returns the
   * snapshot to send first. The snapshot is read lazily so the caller can
   * subscribe to live events before reading it.
   */
  async authorizeStream(userId: string, code: string) {
    const room = await resolveActiveRoom(code)
    await requireMemberRole(room.id, userId)

    const getInitialEvents = () => buildInitialEvents(room)
    return { getInitialEvents }
  },
}
