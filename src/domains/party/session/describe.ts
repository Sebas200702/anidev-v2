/**
 * Says in words what someone just did.
 *
 * @module domains/party/session/describe
 */
import { nameItem, nameItems } from '@party/utils/name-item'
import { formatClock } from '@player/utils/format-time'
import type { CommandData, MembersData, RoomEvent } from './event-types'
import { nameOf } from './selectors'
import type { PartySessionState } from './types'

const describeAdded = ({ payload }: CommandData): string | undefined => {
  const items = payload?.items ?? []
  // A player lined these up; nobody chose them.
  if (items.every(({ origin }) => origin === 'auto')) return
  if (payload?.position === 'now' && items[0])
    return `put on ${nameItem(items[0])}`
  const what = nameItems(items)
  return what && `added ${what}`
}

/** Where it is now, counted from what is on. */
const describeMove = (
  { playback }: PartySessionState,
  { payload, queue }: CommandData
): string => {
  const order = queue?.order ?? []
  const place =
    order.indexOf(payload?.uid ?? '') - order.indexOf(playback?.uid ?? '')
  if (!playback || place < 1) return ''
  return place === 1 ? ' to play next' : ` to number ${place} in line`
}

/** `before` is the room as it was, so a removed item still has a title. */
const describeCommand = (
  before: PartySessionState,
  data: CommandData
): string | undefined => {
  const nameOn = (uid?: string | null) => {
    const item = before.items[uid ?? '']
    return item && nameItem(item)
  }
  const title = nameOn(data.payload?.uid)
  const landed = nameOn(data.playback?.uid)
  switch (data.type) {
    case 'enqueue':
      return describeAdded(data)
    case 'remove':
      return title && `took out ${title}`
    case 'setCurrent':
      return title && `put on ${title}`
    case 'move':
      return title && `moved ${title}${describeMove(before, data)}`
    case 'clear':
      return 'cleared the queue'
    case 'previous':
      return landed ? `went back to ${landed}` : 'went back'
    case 'next':
      return landed ? `skipped to ${landed}` : 'skipped ahead'
    case 'play':
      return 'pressed play'
    case 'pause':
      return 'paused'
    case 'seek':
      return data.playback
        ? `skipped to ${formatClock(data.playback.positionAt.position)}`
        : undefined
    case 'rate':
      return `set the speed to ${data.playback?.rate ?? 1}×`
  }
}

const describeMembers = (data: MembersData): [string, string] | undefined => {
  if (data.action === 'joined') return [data.member.userId, 'came in']
  if (data.action === 'left') {
    if (data.isRemoved) return [data.userId, 'was removed']
    return [data.userId, data.isLost ? 'lost the connection' : 'left']
  }
  if (data.action === 'role' && data.role === 'dj')
    return [data.userId, 'is a DJ now']
  if (data.action === 'host') return [data.userId, 'is the host now']
}

/** An item ended by itself: what comes on, and nobody did it. */
const describeEnd = (
  before: PartySessionState,
  { revision, data }: Extract<RoomEvent, { type: 'command' }>
) => {
  const next = before.items[data.playback?.uid ?? '']
  if (revision <= before.revision || !next) return
  return { actorId: undefined, text: `Now on: ${nameItem(next)}` }
}

/** Who did what, or `undefined` when it is not worth a line. */
export const describeEvent = (
  before: PartySessionState,
  event: RoomEvent
): { actorId?: string; text: string } | undefined => {
  if (event.type === 'command' && event.data.payload?.endedUid)
    return describeEnd(before, event)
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
