/**
 * What the picture says once the room is over, as English keys.
 *
 * @module domains/party/components/RoomStage/endings
 */
import type { PartyEnding } from '@party/session'

export const ENDINGS: Record<PartyEnding, { title: string; text: string }> = {
  host: {
    title: 'This room is closed',
    text: 'The host closed it for everyone.',
  },
  empty: {
    title: 'This room is closed',
    text: 'The last person left, so it closed.',
  },
  idle: {
    title: 'This room is closed',
    text: 'Nobody was around for 5 minutes, so it closed on its own.',
  },
  removed: {
    title: 'You are out of the room',
    text: 'The host took you out, so you cannot go back in.',
  },
  left: { title: 'You left the room', text: 'You can go back in any time.' },
}
