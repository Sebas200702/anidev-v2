/**
 * Party room use cases.
 *
 * @module domains/party/services/room/service
 * @remarks
 * Unknown rooms are 404, closed ones 409, and whoever may not gets 403. Events are
 * broadcast best-effort once the change is committed.
 */
import { DEFAULT_ROLE_PERMISSIONS } from '@party/constants'
import {
  memberAdminRepository,
  memberRepository,
  memberStaleRepository,
} from '@party/repositories/member'
import { roomPeopleRepository, roomRepository } from '@party/repositories/room'
import { previewRooms } from '@party/services/preview'
import { hashRoomPassword } from '@party/utils/room-password'
import { authForbidden } from '@shared/errors/auth-errors'
import {
  requireHost,
  requireMemberRole,
  resolveActiveRoom,
  resolveRoom,
  toPublicRoom,
} from '@party/services/room-access'
import { ensurePartySweeper } from '@party/services/sweeper'
import { broadcast } from '@party/services/room-broadcast'
import { announceJoined } from './announce'
import { broadcastChatLog } from './chat-log'
import { mergeRoles } from './merge-roles'
import { assertCanJoin } from './join-guard'
import {
  clearLiveState,
  departMember,
  touchLiveState,
} from '@party/services/departure'
import type { CreateRoomInput, RoomRulesChange } from './types'
import { buildInitialEvents } from './snapshot'

export const partyRoomService = {
  async create(ownerId: string, input: CreateRoomInput) {
    ensurePartySweeper()
    const { name, accessType, password, chatMode = 'everyone' } = input
    const rolePermissions = mergeRoles(
      DEFAULT_ROLE_PERMISSIONS,
      input.rolePermissions
    )
    const passwordHash = password ? await hashRoomPassword(password) : undefined
    return roomRepository.create({
      ownerId,
      name,
      accessType,
      passwordHash,
      rolePermissions,
      chatMode,
    })
  },

  async list(limit: number) {
    ensurePartySweeper()
    return previewRooms(await roomRepository.listPublicActive(limit))
  },

  /** Rooms the user is inside right now. */
  async listMine(userId: string) {
    return previewRooms(await roomPeopleRepository.listForMember(userId))
  },

  /** A room as seen from its door, and how the viewer stands towards it. */
  async get(code: string, viewerId: string) {
    const room = await resolveRoom(code)
    const [[preview], role, isRemoved] = await Promise.all([
      previewRooms([toPublicRoom(room)]),
      memberRepository.findRole(room.id, viewerId),
      memberAdminRepository.wasRemoved(room.id, viewerId),
    ])
    return { ...preview, viewer: { role: role ?? null, isRemoved } }
  },

  async join(userId: string, code: string, password?: string) {
    ensurePartySweeper()
    const room = await resolveActiveRoom(code)
    await assertCanJoin(room, userId, password)

    const { role, isNew } = await memberRepository.join(room.id, userId)
    if (isNew) await announceJoined({ id: room.id, code }, userId)
    // Back after a reload: they are here, not on their way out.
    else await memberRepository.touch(room.id, userId)
    return { room: toPublicRoom(room), role, userId }
  },

  async leave(userId: string, code: string) {
    const room = await resolveRoom(code)
    await departMember({ id: room.id, code }, userId)
  },

  /** The page is closing: unless it comes back at once, they are gone. */
  async away(userId: string, code: string) {
    const room = await resolveActiveRoom(code)
    await memberStaleRepository.markAway(room.id, userId)
  },

  async heartbeat(userId: string, code: string) {
    const room = await resolveActiveRoom(code)
    const isMember = await memberRepository.touch(room.id, userId)
    if (!isMember) throw authForbidden({ reason: 'not_a_member' })
    await touchLiveState(code)
  },

  async close(userId: string, code: string) {
    const room = await resolveActiveRoom(code)
    await requireHost(room.id, userId)

    if (!(await memberRepository.closeRoom(room.id))) return
    await clearLiveState(code)
    await broadcast(code, { type: 'closed', data: { reason: 'host' } })
  },

  /** Changes what was decided for the roles; single people keep their own. */
  async updateRules(userId: string, code: string, change: RoomRulesChange) {
    const room = await resolveActiveRoom(code)
    await requireHost(room.id, userId)
    const rules = {
      rolePermissions: mergeRoles(room.rolePermissions, change.rolePermissions),
      chatMode: change.chatMode ?? room.chatMode,
    }
    await memberAdminRepository.setRules(room.id, rules)
    await broadcast(code, { type: 'room', data: rules })
    if (room.chatMode === 'off' && rules.chatMode !== 'off') {
      await broadcastChatLog(code)
    }
    return rules
  },

  /**
   * Lets a member subscribe. The snapshot is read lazily, so live events come
   * first; `isMember` stops the stream once the person is out.
   */
  async authorizeStream(userId: string, code: string) {
    const room = await resolveActiveRoom(code)
    await requireMemberRole(room.id, userId)

    const getInitialEvents = () => buildInitialEvents(room)
    const isMember = async () =>
      !!(await memberRepository.findRole(room.id, userId))
    return { getInitialEvents, isMember }
  },
}
