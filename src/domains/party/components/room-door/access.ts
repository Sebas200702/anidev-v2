/**
 * @module domains/party/components/room-door/access
 */
import type { PartyAccessType } from '@party/types'
import { plain, type Say } from '@party/utils/say'

const LINES: Record<PartyAccessType, string> = {
  public: 'Public · anyone can walk in',
  password: 'Password · you need this code and the password',
  invite: 'Invite · only people with the code get in',
}

/** What it takes to get into a room, as its ticket says it. */
export const describeAccess = (
  type: PartyAccessType,
  say: Say = plain
): string => say(LINES[type])
