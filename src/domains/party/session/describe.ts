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
import { clientText } from '@shared/i18n/translate/client'
import { localizeNumber } from '@shared/i18n/format/number'
import { pageLocale } from '@shared/i18n/client'

const describeAdded = ({ payload }: CommandData): string | undefined => {
  const items = payload?.items ?? []
  // A player lined these up; nobody chose them.
  if (items.every(({ origin }) => origin === 'auto')) return
  if (payload?.position === 'now' && items[0])
    return clientText('put on {item}', {
      item: nameItem(items[0], clientText),
    })
  const what = nameItems(items, clientText)
  return what && clientText('added {title}', { title: what })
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
  return place === 1
    ? ` ${clientText('to play next')}`
    : ` ${clientText('to number {place} in line', { place })}`
}

/** `before` is the room as it was, so a removed item still has a title. */
const describeCommand = (
  before: PartySessionState,
  data: CommandData
): string | undefined => {
  const nameOn = (uid?: string | null) => {
    const item = before.items[uid ?? '']
    return item && nameItem(item, clientText)
  }
  const title = nameOn(data.payload?.uid)
  const landed = nameOn(data.playback?.uid)
  switch (data.type) {
    case 'enqueue':
      return describeAdded(data)
    case 'remove':
      return title && clientText('took out {title}', { title })
    case 'setCurrent':
      return title && clientText('put on {item}', { item: title })
    case 'move':
      return (
        title &&
        `${clientText('moved {title}', { title })}${describeMove(before, data)}`
      )
    case 'clear':
      return clientText('cleared the queue')
    case 'previous':
      return landed
        ? clientText('went back to {title}', { title: landed })
        : clientText('went back')
    case 'next':
      return landed
        ? clientText('skipped to {title}', { title: landed })
        : clientText('skipped ahead')
    case 'play':
      return clientText('pressed play')
    case 'pause':
      return clientText('paused')
    case 'seek':
      return data.playback
        ? clientText('skipped to {title}', {
            title: formatClock(data.playback.positionAt.position),
          })
        : undefined
    case 'rate':
      return clientText('set the speed to {speed}', {
        speed: localizeNumber(pageLocale(), `${data.playback?.rate ?? 1}×`),
      })
  }
}

const describeMembers = (data: MembersData): [string, string] | undefined => {
  if (data.action === 'joined')
    return [data.member.userId, clientText('came in')]
  if (data.action === 'left') {
    if (data.isRemoved) return [data.userId, clientText('was removed')]
    const how = data.isLost
      ? clientText('lost the connection')
      : clientText('left')
    return [data.userId, how]
  }
  if (data.action === 'role' && data.role === 'dj')
    return [data.userId, clientText('is a DJ now')]
  if (data.action === 'host')
    return [data.userId, clientText('is the host now')]
}

/** An item ended by itself: what comes on, and nobody did it. */
const describeEnd = (
  before: PartySessionState,
  { revision, data }: Extract<RoomEvent, { type: 'command' }>
) => {
  const next = before.items[data.playback?.uid ?? '']
  if (revision <= before.revision || !next) return
  const title = nameItem(next, clientText)
  return { actorId: undefined, text: clientText('Now on: {title}', { title }) }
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
