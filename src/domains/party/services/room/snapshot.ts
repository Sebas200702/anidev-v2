/**
 * Initial events sent to a client that just opened the room stream.
 *
 * @module domains/party/services/room/snapshot
 */
import { chatLogStore } from '@party/cache/chat-log'
import { playbackStateStore } from '@party/cache/playback-state'
import { queueStateStore } from '@party/cache/queue-state'
import { memberRepository } from '@party/repositories/member'
import type { PartyEvent } from '@party/schemas'
import type { PartyChatMode, PartyRolePermissions } from '@party/types'

/** The room, its members and its chat, then the queue, then the playback state when one is stored. */
export const buildInitialEvents = async (room: {
  id: number
  code: string
  revision: number
  name: string
  rolePermissions: PartyRolePermissions
  chatMode: PartyChatMode
}): Promise<PartyEvent[]> => {
  const isChatOn = room.chatMode !== 'off'
  const [members, messages, queue, playback] = await Promise.all([
    memberRepository.list(room.id),
    isChatOn ? chatLogStore.list(room.code) : [],
    queueStateStore.get(room.code),
    playbackStateStore.get(room.code),
  ])
  const events: PartyEvent[] = [
    {
      type: 'room',
      data: {
        name: room.name,
        rolePermissions: room.rolePermissions,
        chatMode: room.chatMode,
      },
    },
    {
      type: 'members',
      data: { action: 'snapshot', members },
    },
  ]
  if (isChatOn) {
    events.push({ type: 'chat', data: { action: 'snapshot', messages } })
  }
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
