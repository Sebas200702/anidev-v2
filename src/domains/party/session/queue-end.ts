/**
 * The room's queue is over: what the host chose for that happens for everyone.
 *
 * @module domains/party/session/queue-end
 * @remarks
 * "When nothing is left" of the host's preferences, run on their device. "Exit"
 * is about one person's player, so in a room it just stops.
 */
import { type CommandInput, createCommand } from '@player/commands/envelope'
import { runQueueEnd } from '@player/services/queue-end'
import { playerStore } from '@player/stores/use-player-store/store'
import { toPartyItem, toPlayerItem } from '@party/utils/to-party-item'
import type { PartyQueueItem } from '@party/schemas'
import { sendCommand } from './commands'
import type { RoomEvent } from './event-types'
import { selectMe } from './selectors'
import { partySessionStore } from './store'
import type { PartySessionState } from './types'

/** The player's words for it; the first thing added to an idle room starts. */
const go = (command: CommandInput): void => {
  const { items, order } = partySessionStore.getState()
  if (command.type === 'enqueueMany') {
    const fresh = command.items.filter(({ uid }) => !items[uid])
    const [first] = command.items
    if (fresh.length > 0)
      void sendCommand({
        type: 'enqueue',
        payload: { items: fresh.map(toPartyItem) },
      })
    else if (first)
      void sendCommand({ type: 'setCurrent', payload: { uid: first.uid } })
  } else if (command.type === 'next' && 'wrap' in command && command.wrap) {
    void sendCommand({ type: 'setCurrent', payload: { uid: order[0] ?? null } })
  }
}

/** What ended last, when `event` left the room with nothing on. */
export const endedLast = (
  before: PartySessionState,
  after: PartySessionState,
  event: RoomEvent
): PartyQueueItem | undefined => {
  if (event.type !== 'command' || !event.data.payload?.endedUid) return
  if (after.playback?.uid || selectMe(after)?.role !== 'host') return
  return before.items[event.data.payload.endedUid]
}

/** Goes on after `item` as the host prefers. */
export const goOnAfter = (item: PartyQueueItem): void => {
  const { onEnd } = playerStore.getState().prefs.queue
  if (onEnd === 'exit') return
  const send = (command: CommandInput) => {
    go(command)
    return createCommand(command, 0)
  }
  void runQueueEnd(onEnd, toPlayerItem(item), { send })
}
