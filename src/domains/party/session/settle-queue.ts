/**
 * What the host wants done with the queue when they play something else.
 *
 * @module domains/party/session/settle-queue
 * @remarks
 * "Playing something else" of their queue preferences, applied to the room.
 * Only the host's own plays may empty it: nobody else's preference erases what
 * the others brought. What a player lined up by itself always goes.
 */
import { askChoice } from '@player/services/ask-choice'
import { playerStore } from '@player/stores/use-player-store/store'
import { selectMe } from './selectors'
import { partySessionStore } from './store'
import { clientText } from '@shared/i18n/translate/client'

const askHost = () =>
  askChoice({
    title: clientText("Replace the room's queue with this?"),
    description: clientText('There are things waiting in it.'),
    choices: [
      { id: 'replace', label: clientText('Replace queue'), isPrimary: true },
      { id: 'keep', label: clientText('Keep queue') },
    ],
  })

/** @returns Whether to empty the queue; `null` when they thought better of it */
export const settleQueue = async (
  resourceId: string,
  ask: () => Promise<string | null> = askHost
): Promise<boolean | null> => {
  const state = partySessionStore.getState()
  const { onPlay } = playerStore.getState().prefs.queue
  if (onPlay === 'keep' || selectMe(state)?.role !== 'host') return false
  const { order, items, playback } = state
  if (order.some((uid) => items[uid]?.resourceId === resourceId)) return false
  const isSomethingWaiting = order
    .slice(order.indexOf(playback?.uid ?? '') + 1)
    .some((uid) => items[uid]?.origin !== 'auto')
  if (!isSomethingWaiting) return false
  if (onPlay === 'replace') return true
  const answer = await ask()
  return answer === null ? null : answer === 'replace'
}
