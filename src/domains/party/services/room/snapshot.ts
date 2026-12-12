/**
 * Initial events sent to a client that just opened the room stream.
 *
 * @module domains/party/services/room/snapshot
 */
import { playbackStateStore } from '@party/cache/playback-state'
import { memberRepository } from '@party/repositories/member'
import type { PartyEvent } from '@party/schemas'

/** Members first, then the playback state when one is stored. */
export const buildInitialEvents = async (room: {
  id: number
  code: string
  revision: number
}): Promise<PartyEvent[]> => {
  const [members, playback] = await Promise.all([
    memberRepository.list(room.id),
    playbackStateStore.get(room.code),
  ])
  const events: PartyEvent[] = [
    {
      type: 'members',
      data: {
        action: 'snapshot',
        members: members.map(({ userId, role }) => ({ userId, role })),
      },
    },
  ]
  if (playback) {
    events.push({ type: 'playback', revision: room.revision, data: playback })
  }
  return events
}
