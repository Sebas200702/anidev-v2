/**
 * Applies a `members` event.
 *
 * @module domains/party/session/reduce-members
 */
import type { MembersData } from './event-types'
import { withTones } from './tones'
import type { PartyMember, PartySessionState } from './types'

const patch = (
  members: readonly PartyMember[],
  userId: string,
  change: Partial<PartyMember>
) =>
  members.map((member) =>
    member.userId === userId ? { ...member, ...change } : member
  )

const makeHost = (members: readonly PartyMember[], userId: string) =>
  patch(members, userId, { role: 'host', overrides: {} })

const nextMembers = (
  members: readonly PartyMember[],
  data: MembersData
): readonly PartyMember[] => {
  switch (data.action) {
    case 'snapshot':
      return data.members
    case 'joined':
      return [
        ...members.filter(({ userId }) => userId !== data.member.userId),
        data.member,
      ]
    case 'left': {
      const rest = members.filter(({ userId }) => userId !== data.userId)
      return data.newHostId ? makeHost(rest, data.newHostId) : rest
    }
    case 'role':
      // The server drops the person's own permissions with a new role.
      return patch(members, data.userId, { role: data.role, overrides: {} })
    case 'permissions':
      return patch(members, data.userId, { overrides: data.overrides })
    case 'chat':
      return patch(members, data.userId, { canChat: data.canChat })
    case 'host':
      return makeHost(
        patch(members, data.previousHostId, { role: 'dj', overrides: {} }),
        data.userId
      )
  }
}

export const reduceMembers = (
  state: PartySessionState,
  data: MembersData
): PartySessionState => {
  const inherited =
    (data.action === 'left' && data.newHostId === state.userId) ||
    (data.action === 'host' && data.userId === state.userId)
  const goneId = data.action === 'left' ? data.userId : undefined
  const ending = data.action === 'left' && data.isRemoved ? 'removed' : 'left'
  return {
    ...state,
    members: withTones(nextMembers(state.members, data)),
    asks: goneId
      ? state.asks.filter(({ userId }) => userId !== goneId)
      : state.asks,
    isNewHost: state.isNewHost || inherited,
    ending:
      goneId !== undefined && goneId === state.userId ? ending : state.ending,
  }
}
