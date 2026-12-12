/**
 * Keeps `localStorage` in sync with the player store.
 *
 * @module domains/player/stores/use-player-store/persist
 */
import { writePrefs, writeQueueSnapshot } from '@player/services/persistence'
import { getPositionAt } from '@player/utils/playback-position'
import { playerStore } from './store'

type Store = typeof playerStore

const saveQueue = (store: Store) => {
  const { queue, playback } = store.getState()
  writeQueueSnapshot(queue, getPositionAt(playback, Date.now()))
}

/**
 * Starts saving prefs and the queue whenever they change, and refreshes the
 * saved position on `pagehide`.
 *
 * @returns A function that stops the synchronisation.
 */
export const startPlayerPersistence = (store: Store = playerStore) => {
  const unsubscribe = store.subscribe((state, previous) => {
    if (state.prefs !== previous.prefs) writePrefs(state.prefs)
    if (state.queue !== previous.queue) saveQueue(store)
  })
  const onPageHide = () => saveQueue(store)
  globalThis.addEventListener?.('pagehide', onPageHide)
  return () => {
    unsubscribe()
    globalThis.removeEventListener?.('pagehide', onPageHide)
  }
}
