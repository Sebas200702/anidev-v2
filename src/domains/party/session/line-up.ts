/**
 * Lines up what follows in the room, as the host's queue preferences say.
 *
 * @module domains/party/session/line-up
 * @remarks
 * Runs on the host's device only, so it happens once and with one person's
 * preferences ("What goes on by itself"). The next episodes or chapters go
 * behind what people added, a page at a time.
 */
import type { MediaItem } from '@player/types'
import { getContextKey, markAuto } from '@player/services/queue'
import { playerStore } from '@player/stores/use-player-store/store'
import { QUEUE_LOW_WATER } from '@player/utils/queue-window'
import { toPartyItem, toPlayerItem } from '@party/utils/to-party-item'
import { sendCommand } from './commands'
import { fetchFollowing } from './following'
import { selectMe } from './selectors'
import { partySessionStore } from './store'
import type { PartySessionState } from './types'

/** Most items one command may carry. */
const BATCH = 100

const currentOf = (state: PartySessionState): MediaItem | undefined => {
  const item = state.items[state.playback?.uid ?? '']
  return item && toPlayerItem(item)
}

/** Whether few are left of what follows `current`, and nothing else waits. */
const isDue = (state: PartySessionState, current: MediaItem): boolean => {
  const key = getContextKey(current)
  const lined = state.order
    .slice(state.order.indexOf(current.uid) + 1)
    .flatMap((uid) => {
      const item = state.items[uid]
      return item?.origin === 'auto' ? [toPlayerItem(item)] : []
    })
  return (
    lined.length <= QUEUE_LOW_WATER &&
    lined.every((item) => getContextKey(item) === key)
  )
}

const isWanted = (state: PartySessionState, current: MediaItem) =>
  state.isReady &&
  selectMe(state)?.role === 'host' &&
  (current.kind === 'episode' || current.kind === 'manga') &&
  playerStore.getState().prefs.queue.autoNext.includes(current.kind) &&
  isDue(state, current)

/** Starts lining up; returns how to stop. */
export const startLineUp = (fetchNext = fetchFollowing): (() => void) => {
  let isBusy = false
  /** What was already asked for the work that is on. */
  let asked = ''

  const run = async (): Promise<void> => {
    const state = partySessionStore.getState()
    const current = currentOf(state)
    if (isBusy || !current || !isWanted(state, current)) return
    const last = state.order.at(-1)
    const question = `${state.code}|${getContextKey(current)}|${last}`
    if (question === asked) return
    asked = question
    isBusy = true
    try {
      const items = await fetchNext(current, Object.values(state.items))
      const now = partySessionStore.getState()
      const on = currentOf(now)
      if (now.code !== state.code || on?.uid !== current.uid) return
      const isNew = ({ uid }: MediaItem) => !now.items[uid]
      const fresh = items.filter(isNew).slice(0, BATCH)
      if (fresh.length > 0)
        await sendCommand({
          type: 'enqueue',
          payload: { items: fresh.map(markAuto).map(toPartyItem) },
        })
    } finally {
      isBusy = false
      // The room moved on meanwhile, and that call found this one busy.
      if (currentOf(partySessionStore.getState())?.uid !== current.uid)
        void run()
    }
  }

  const stop = partySessionStore.subscribe((state, previous) => {
    if (state.playback?.uid !== previous.playback?.uid) asked = ''
    if (
      state.order !== previous.order ||
      state.playback?.uid !== previous.playback?.uid ||
      state.members !== previous.members ||
      state.isReady !== previous.isReady
    )
      void run()
  })
  void run()
  return stop
}
