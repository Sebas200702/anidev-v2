/**
 * Keeps storage in sync with the player store.
 *
 * @module domains/player/stores/use-player-store/persist
 */
import {
  readPrefs,
  writePrefs,
  writeQueueSnapshot,
} from '@player/services/persistence'
import { PREFS_STORAGE_KEY } from '@player/constants'
import { getPositionAt } from '@player/utils/playback-position'
import { playerStore } from './store'

type Store = typeof playerStore

const saveQueue = (store: Store) => {
  const { queue, playback, prefs } = store.getState()
  writeQueueSnapshot(
    queue,
    getPositionAt(playback, Date.now()),
    prefs.queue.isKept
  )
}

/**
 * Starts saving prefs and the queue whenever they change, and refreshes the
 * saved position on `pagehide`.
 *
 * Another tab's prefs (`storage` event) are adopted without writing them back.
 *
 * @returns A function that stops the synchronisation.
 */
export const startPlayerPersistence = (store: Store = playerStore) => {
  let isAdoptingPrefs = false
  const unsubscribe = store.subscribe((state, previous) => {
    if (state.prefs !== previous.prefs && !isAdoptingPrefs)
      writePrefs(state.prefs)
    if (state.queue !== previous.queue) saveQueue(store)
  })
  const onPageHide = () => saveQueue(store)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== PREFS_STORAGE_KEY) return
    isAdoptingPrefs = true
    store.setState({ prefs: readPrefs() })
    isAdoptingPrefs = false
  }
  globalThis.addEventListener?.('pagehide', onPageHide)
  globalThis.addEventListener?.('storage', onStorage)
  return () => {
    globalThis.removeEventListener?.('storage', onStorage)
    unsubscribe()
    globalThis.removeEventListener?.('pagehide', onPageHide)
  }
}
