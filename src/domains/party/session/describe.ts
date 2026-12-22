/**
 * Says in words what someone just did.
 *
 * @module domains/party/session/describe
 */
import type { CommandData, MembersData, RoomEvent } from './event-types'
import { nameOf } from './selectors'
import type { PartySessionState } from './types'

const describeAdded = ({ payload }: CommandData): string | undefined => {
  const items = payload?.items ?? []
  if (payload?.position === 'now' && items[0]) return `put on ${items[0].title}`
  if (items.length > 1) return `added ${items.length} things`
  return items[0] ? `added ${items[0].title}` : undefined
}

/** `before` is the room as it was, so a removed item still has a title. */
const describeCommand = (
  before: PartySessionState,
  data: CommandData
): string | undefined => {
  const title = before.items[data.payload?.uid ?? '']?.title
  switch (data.type) {
    case 'enqueue':
      return describeAdded(data)
    case 'remove':
      return title && `took out ${title}`
    case 'setCurrent':
      return title && `put on ${title}`
    case 'move':
      return title && `moved ${title}`
    case 'clear':
      return 'cleared the queue'
    case 'previous':
      return 'went back'
    case 'next':
      return data.payload?.endedUid ? undefined : 'skipped ahead'
    case 'play':
      return 'pressed play'
    case 'pause':
      return 'paused'
    case 'seek':
      return 'jumped to another moment'
    case 'rate':
      return `set the speed to ${data.playback?.rate ?? 1}×`
  }
}

const describeMembers = (data: MembersData): [string, string] | undefined => {
  if (data.action === 'joined') return [data.member.userId, 'came in']
  if (data.action === 'left')
    return [data.userId, data.isRemoved ? 'was removed' : 'left']
  if (data.action === 'role' && data.role === 'dj')
    return [data.userId, 'is now a DJ']
  if (data.action === 'host') return [data.userId, 'is now the host']
}

/** Who did what, or `undefined` when it is not worth a line. */
export const describeEvent = (
  before: PartySessionState,
  event: RoomEvent
): { actorId: string; text: string } | undefined => {
  let said: [string, string | undefined] | undefined
  if (event.type === 'members') said = describeMembers(event.data)
  else if (event.type === 'command' && event.revision > before.revision)
    said = [event.data.actorId, describeCommand(before, event.data)]
  if (!said?.[1]) return
  const [actorId, what] = said
  // People see their own actions happen; no need to tell them.
  if (actorId === before.userId) return
  const name =
    event.type === 'members' && event.data.action === 'joined'
      ? event.data.member.name
      : nameOf(before, actorId)
  return { actorId, text: `${name} ${what}` }
}
