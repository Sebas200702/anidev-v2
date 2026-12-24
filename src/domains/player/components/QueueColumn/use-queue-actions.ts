/**
 * Store-connected handlers of the queue column.
 *
 * @module domains/player/components/QueueColumn/use-queue-actions
 * @remarks
 * Every queue change is a `dispatch`; the crossfade length is a preference
 * written to the store. Handlers read the store when they run, so they are
 * never stale and keep a stable identity.
 */
import { dispatch } from '@player/commands'
import { playerStore } from '@player/stores/use-player-store/store'
import type { RepeatMode } from '@player/types'
import { skipInAutoQueue } from '@player/utils/auto-queue-skips'
import { getKeyboardTarget } from '@player/utils/queue-reorder'
import { useMemo, useState } from 'react'
import { clearUpcoming } from './clear-upcoming'
import { toQueueIndex } from './helpers'
import type { QueueActions } from './QueueColumnView'

const NEXT_REPEAT: Record<RepeatMode, RepeatMode> = {
  off: 'all',
  all: 'one',
  one: 'off',
}

const getUpcoming = () => {
  const { queue } = playerStore.getState()
  return queue.playOrder.slice(queue.cursor + 1)
}

/** Actions for the queue UI plus the text to announce after a key move. */
export const useQueueActions = () => {
  const [announcement, setAnnouncement] = useState('')
  const actions = useMemo<QueueActions>(() => {
    const move = (uid: string, upcomingIndex: number) =>
      dispatch({
        type: 'move',
        uid,
        toIndex: toQueueIndex(playerStore.getState().queue, upcomingIndex),
      })
    return {
      onSelect: (uid) => {
        dispatch({ type: 'jumpTo', uid })
        void import('./follow-item').then((m) => m.followItem(uid))
      },
      onRemove(uid) {
        const item = playerStore.getState().queue.items[uid]
        if (item) skipInAutoQueue(item)
        dispatch({ type: 'remove', uid })
      },
      onPlayNext: (uid) => move(uid, 0),
      onMove: move,
      onKeyMove(uid, key) {
        const upcoming = getUpcoming()
        const target = getKeyboardTarget(
          upcoming.indexOf(uid),
          upcoming.length,
          key
        )
        if (target === undefined) return
        move(uid, target)
        const title = playerStore.getState().queue.items[uid]?.title ?? ''
        setAnnouncement(
          `${title} moved to position ${target + 1} of ${upcoming.length}`
        )
      },
      onClear: clearUpcoming,
      onClearHistory: () => dispatch({ type: 'restoreHistory', entries: [] }),
      onShuffle: () =>
        dispatch({
          type: 'setShuffle',
          enabled: !playerStore.getState().queue.shuffle.enabled,
        }),
      onRepeat: () =>
        dispatch({
          type: 'setRepeat',
          mode: NEXT_REPEAT[playerStore.getState().queue.repeat],
        }),
      onCrossfade: (seconds) =>
        playerStore.setState((state) => ({
          prefs: { ...state.prefs, crossfadeSeconds: seconds },
        })),
    }
  }, [])
  return { actions, announcement }
}
