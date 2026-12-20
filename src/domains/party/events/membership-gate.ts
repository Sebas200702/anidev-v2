/**
 * Membership gate of a live SSE stream.
 *
 * @module domains/party/events/membership-gate
 * @remarks
 * A stream is authorized once, when it opens. Without this gate it would keep
 * receiving the room's events after its user left, so every live event is
 * checked first: the user's own `left` event ends the stream at once, and any
 * other event is delivered only while the user is still a member. A failed
 * membership lookup closes the stream (fail closed); the browser reconnects
 * and is authorized again.
 */
import type { PartyEvent } from '@party/schemas'

export interface MembershipGateOptions {
  userId?: string
  /** Current membership of the stream's user. */
  isMember?: () => Promise<boolean>
}

export type GateVerdict = 'deliver' | 'close'

const isOwnLeave = (event: PartyEvent, userId?: string) => {
  if (event.type !== 'members' || !userId) return false
  const data = event.data as { action?: unknown; userId?: unknown } | null
  return data?.action === 'left' && data.userId === userId
}

export const createMembershipGate =
  ({ userId, isMember }: MembershipGateOptions) =>
  async (event: PartyEvent): Promise<GateVerdict> => {
    if (isOwnLeave(event, userId)) return 'close'
    if (!isMember || event.type === 'closed') return 'deliver'
    try {
      return (await isMember()) ? 'deliver' : 'close'
    } catch {
      return 'close'
    }
  }
