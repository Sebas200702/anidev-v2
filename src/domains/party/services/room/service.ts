/**
 * Party room use cases.
 *
 * @module domains/party/services/room/service
 * @remarks
 * Rooms are addressed by their public `code`. Authorization failures surface as
 * `authForbidden` (403), unknown rooms as 404 and closed rooms as 409.
 * Membership events are broadcast best-effort after the change is committed.
 */
import { DEFAULT_ROLE_PERMISSIONS } from '@party/constants'
import {
  memberAdminRepository,
  memberRepository,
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
} from './access'
import { ensurePartySweeper } from '@party/services/sweeper'
import { broadcast } from './broadcast'
import { broadcastChatLog } from './chat-log'
import { assertCanJoin } from './join-guard'
import { clearLiveState, touchLiveState } from './live-state'
import type { CreateRoomInput, RoomRulesChange } from './types'
import { buildInitialEvents } from './snapshot'

export const partyRoomService = {
  async create(ownerId: string, input: CreateRoomInput) {
    ensurePartySweeper()
    const { name, accessType, password, chatMode = 'everyone' } = input
    const rolePermissions = {
      ...DEFAULT_ROLE_PERMISSIONS,
      ...input.rolePermissions,
    }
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
    if (isNew) {
      const member = await memberRepository.findView(room.id, userId)
      await broadcast(code, {
        type: 'members',
        data: { action: 'joined', member },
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

  async close(userId: string, code: string) {
    const room = await resolveActiveRoom(code)
    await requireHost(room.id, userId)

    if (!(await memberRepository.closeRoom(room.id))) return
    await clearLiveState(code)
    await broadcast(code, { type: 'closed', data: { reason: 'host' } })
  },

  /**
   * Changes what the roles may do or who may write in the chat; what was
   * decided about single people stays.
   */
  async updateRules(userId: string, code: string, change: RoomRulesChange) {
    const room = await resolveActiveRoom(code)
    await requireHost(room.id, userId)
    const rules = {
      rolePermissions: { ...room.rolePermissions, ...change.rolePermissions },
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
   * Authorizes an SSE subscription (members only, active rooms) and returns the
   * snapshot to send first. The snapshot is read lazily so the caller can
   * subscribe to live events before reading it. `isMember` re-checks the
   * membership, so the stream can stop once the user leaves or is removed.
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
