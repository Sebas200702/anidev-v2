/**
 * Who may write in a room's chat.
 *
 * @module domains/party/policies/chat/policy
 * @remarks
 * Pure and shared with the client. What the host decided about one person wins
 * over the room's mode and survives a change of mode or role, so somebody muted
 * stays muted and somebody picked stays picked.
 */
import type { PartyChatMode, PartyMemberRole } from '@party/types'

export const canWrite = (
  member: { role: PartyMemberRole; canChat: boolean | null },
  mode: PartyChatMode
): boolean => {
  if (mode === 'off') return false
  if (member.role === 'host') return true
  return member.canChat ?? mode === 'everyone'
}
