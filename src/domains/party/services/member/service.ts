/**
 * What happens to the people of a room.
 *
 * @module domains/party/services/member/service
 * @remarks
 * Every change is host only and never touches the host: they are nobody's
 * listener, and the room always has one. Changes are announced after they are
 * stored, so a client that missed one heals on its next snapshot.
 */
import { partyMemberNotFound } from '@party/errors'
import {
  memberAdminRepository,
  memberRepository,
} from '@party/repositories/member'
import type { UpdatePartyMemberBody } from '@party/schemas'
import {
  requireHost,
  requireMemberRole,
  resolveActiveRoom,
  resolveRoom,
} from '@party/services/room/access'
import { broadcast } from '@party/services/room/broadcast'
import { authForbidden } from '@shared/errors/auth-errors'

/** The room, once the caller is its host and the target another member. */
const resolveTarget = async (
  actorId: string,
  code: string,
  targetId: string
) => {
  const room = await resolveActiveRoom(code)
  await requireHost(room.id, actorId)
  const role = await memberRepository.findRole(room.id, targetId)
  if (!role) throw partyMemberNotFound(code, targetId)
  if (role === 'host') throw authForbidden({ reason: 'host_role_is_fixed' })
  return room
}

const storeChange = (
  roomId: number,
  userId: string,
  change: UpdatePartyMemberBody
): Promise<boolean> => {
  if ('role' in change)
    return memberRepository.setRole(roomId, userId, change.role)
  if ('overrides' in change)
    return memberAdminRepository.setOverrides(roomId, userId, change.overrides)
  return memberAdminRepository.setCanChat(roomId, userId, change.canChat)
}

const actionOf = (change: UpdatePartyMemberBody) => {
  if ('role' in change) return 'role'
  return 'overrides' in change ? 'permissions' : 'chat'
}

export const partyMemberService = {
  async list(userId: string, code: string) {
    const room = await resolveRoom(code)
    await requireMemberRole(room.id, userId)
    return memberRepository.list(room.id)
  },

  /**
   * Changes the role (dropping the person's own permission changes), those
   * changes, or whether they may write in the chat.
   */
  async update(
    actorId: string,
    code: string,
    targetId: string,
    change: UpdatePartyMemberBody
  ) {
    const room = await resolveTarget(actorId, code, targetId)
    if (!(await storeChange(room.id, targetId, change))) {
      throw partyMemberNotFound(code, targetId)
    }
    await broadcast(code, {
      type: 'members',
      data: { action: actionOf(change), userId: targetId, ...change },
    })
  },

  /** Takes someone out; they cannot come back to this room. */
  async remove(actorId: string, code: string, targetId: string) {
    const room = await resolveTarget(actorId, code, targetId)
    if (!(await memberAdminRepository.remove(room.id, targetId))) {
      throw partyMemberNotFound(code, targetId)
    }
    await broadcast(code, {
      type: 'members',
      data: { action: 'left', userId: targetId, isRemoved: true },
    })
  },

  /** Hands the room over; the old host stays as a DJ. */
  async makeHost(actorId: string, code: string, targetId: string) {
    const room = await resolveTarget(actorId, code, targetId)
    if (
      !(await memberAdminRepository.transferHost(room.id, actorId, targetId))
    ) {
      throw partyMemberNotFound(code, targetId)
    }
    await broadcast(code, {
      type: 'members',
      data: { action: 'host', userId: targetId, previousHostId: actorId },
    })
  },
}
