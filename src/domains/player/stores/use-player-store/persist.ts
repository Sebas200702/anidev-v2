/**
 * Keeps storage in sync with the player store.
 *
 * @module domains/player/stores/use-player-store/persist
 */
import {
  createSnapshot,
  fetchAccountQueue,
  flushAccountQueue,
  migrateLegacyNormalize,
  readPrefs,
  scheduleAccountQueueSave,
  writePrefs,
  writeQueueSnapshot,
} from '@player/services/persistence'
import { getCurrentUid } from '@player/services/queue'
import { isInRoom } from '@player/services/room-session/store'
import { PREFS_STORAGE_KEY } from '@player/constants'
import { getPositionAt } from '@player/utils/playback-position'
import { createPlayback } from './initial'
import { playerStore } from './store'

type Store = typeof playerStore

const saveQueue = (store: Store) => {
  // A room's queue is not this person's: theirs is already saved.
  if (isInRoom()) return
  const { queue, playback, prefs } = store.getState()
  writeQueueSnapshot(
    queue,
    getPositionAt(playback, Date.now()),
    prefs.queue.keep !== 'session'
  )
  if (prefs.queue.keep === 'account')
    scheduleAccountQueueSave(
      createSnapshot(queue, getPositionAt(playback, Date.now()))
    )
}

/**
 * "On all my devices": a device with an empty queue takes the account's one,
 * paused where it was left. A queue already here is never replaced.
 */
const restoreFromAccount = async (store: Store): Promise<void> => {
  if (store.getState().prefs.queue.keep !== 'account') return
  const snapshot = await fetchAccountQueue()
  if (!snapshot || isInRoom() || store.getState().queue.order.length > 0) return
  const uid = getCurrentUid(snapshot.queue)
  store.setState({
    queue: snapshot.queue,
    playback: createPlayback(uid, snapshot.position, 'paused'),
  })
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
  migrateLegacyNormalize()
  void restoreFromAccount(store)
  const unsubscribe = store.subscribe((state, previous) => {
    if (state.prefs !== previous.prefs && !isAdoptingPrefs)
      writePrefs(state.prefs)
    if (
      state.queue !== previous.queue ||
      state.prefs.queue.keep !== previous.prefs.queue.keep
    )
      saveQueue(store)
  })
  const onPageHide = () => {
    saveQueue(store)
    flushAccountQueue()
  }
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
