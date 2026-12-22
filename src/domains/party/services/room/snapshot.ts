/**
 * Initial events sent to a client that just opened the room stream.
 *
 * @module domains/party/services/room/snapshot
 */
import { playbackStateStore } from '@party/cache/playback-state'
import { queueStateStore } from '@party/cache/queue-state'
import { memberRepository } from '@party/repositories/member'
import type { PartyEvent } from '@party/schemas'
import type { PartyRolePermissions } from '@party/types'

/** The room and its members, then the queue, then the playback state when one is stored. */
export const buildInitialEvents = async (room: {
  id: number
  code: string
  revision: number
  name: string
  rolePermissions: PartyRolePermissions
}): Promise<PartyEvent[]> => {
  const [members, queue, playback] = await Promise.all([
    memberRepository.list(room.id),
    queueStateStore.get(room.code),
    playbackStateStore.get(room.code),
  ])
  const events: PartyEvent[] = [
    {
      type: 'room',
      data: { name: room.name, rolePermissions: room.rolePermissions },
    },
    {
      type: 'members',
      data: { action: 'snapshot', members },
    },
  ]
  events.push({
    type: 'queue',
    revision: room.revision,
    data: { items: queue.order.map((uid) => queue.items[uid]) },
  })
  if (playback) {
    events.push({ type: 'playback', revision: room.revision, data: playback })
  }
  return events
}
