/**
 * The X of the floating player.
 *
 * @module domains/player/commands/close-player
 * @remarks
 * On one's own it empties the queue, asking first when something besides the
 * current item would be lost, and the toast brings it all back. In a room the
 * player *is* the room, so closing it leaves through the room's own way out
 * (which asks a host first): one's own queue comes back, paused and out of
 * sight.
 */
import { clientText } from '@shared/i18n/translate/client'
import { confirmAction } from '@components/confirm'
import { toast } from '@components/toaster'
import { getCurrentUid } from '@player/services/queue'
import { captureEntries } from '@player/services/queue-restore'
import { type PlayerRoom, roomSessionStore } from '@player/services/room-state'
import { createPlayback } from '@player/stores/use-player-store/initial'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import type { QueueState } from '@player/types'
import { countNoun, nounFor } from '@player/utils/media-noun'
import { getPositionAt } from '@player/utils/playback-position'
import { dispatch } from './dispatch'
import { canRestore, restoreRemoved } from './restore-queue'

const leaveRoom = async (
  leave: NonNullable<PlayerRoom['leave']>,
  anchor?: HTMLElement
) => {
  if ((await leave(anchor)) === false) return
  const own = selectCurrentItem(playerStore.getState())
  playerStore.setState(({ ui }) => ({
    ui: { ...ui, layerMode: 'hidden', dismissedUid: own?.uid },
  }))
}

/** The question, or `undefined` when only the current item would go. */
const describeLoss = (queue: QueueState): string | undefined => {
  const waiting = queue.playOrder.slice(queue.cursor + 1).flatMap((uid) => {
    const item = queue.items[uid]
    return item ? [item] : []
  })
  if (waiting.length > 0) {
    const verb = waiting.length === 1 ? 'is' : 'are'
    return clientText(`{items} ${verb} waiting in it.`, {
      items: countNoun(waiting.length, nounFor(waiting)),
    })
  }
  const current = getCurrentUid(queue)
  return queue.history.some((uid) => uid !== current)
    ? clientText('Your history will be cleared.')
    : undefined
}

const reopen = (snapshot: QueueState, position: number, rate: number) => {
  const items = Object.values(snapshot.items)
  if (!canRestore(items)) return
  const { queue } = playerStore.getState()
  if (queue.order.length === 0 && queue.history.length === 0) {
    playerStore.setState({
      queue: {
        ...snapshot,
        revision: queue.revision + 1,
        restartNonce: queue.restartNonce,
      },
      playback: createPlayback(
        getCurrentUid(snapshot),
        position,
        'paused',
        rate
      ),
    })
    return
  }
  // Something was started since: it stays, the old queue goes behind it.
  const uids = snapshot.playOrder.slice(Math.max(0, snapshot.cursor))
  restoreRemoved(captureEntries(snapshot, uids))
  const history = [...snapshot.history, ...queue.history].flatMap((uid) => {
    const item = snapshot.items[uid] ?? queue.items[uid]
    return item ? [item] : []
  })
  dispatch({ type: 'restoreHistory', entries: history })
}

/** @param anchor - The button pressed; a swipe has none */
export const closePlayer = async (anchor?: HTMLElement): Promise<void> => {
  const { room } = roomSessionStore.getState()
  if (room?.leave) return leaveRoom(room.leave, anchor)
  const { queue } = playerStore.getState()
  const isEmpty = queue.order.length === 0 && queue.history.length === 0
  if (room || isEmpty) {
    dispatch({ type: 'clear' })
    return
  }
  const body = describeLoss(queue)
  if (body) {
    const answer = await confirmAction({
      anchor,
      title: clientText('Close the player?'),
      body,
      confirmLabel: clientText('Close'),
    })
    if (!answer || roomSessionStore.getState().room) return
  }
  const { queue: snapshot, playback } = playerStore.getState()
  const position = getPositionAt(playback, Date.now())
  dispatch({ type: 'clear' })
  toast({
    kind: 'removed',
    title: clientText('Player closed'),
    action: {
      label: clientText('Undo'),
      run: () => reopen(snapshot, position, playback.rate),
    },
  })
}
