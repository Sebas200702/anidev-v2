/**
 * Opening the page of something puts it on in the room.
 *
 * @module domains/party/session/take-page
 * @remarks
 * Only for who may change what plays without asking; for anybody else the
 * page stays as a page and nobody is bothered. After a reload the room's
 * state is not here yet, so it waits for it.
 */
import type { MediaItem } from '@player/types'
import { putOn } from './enqueue'
import { can } from './selectors'
import { partySessionStore } from './store'
import type { PartySessionState } from './types'

/** Time the server's answer may take before the same page counts again. */
const TAKING_MS = 3000

let taking: { resourceId: string; until: number } | undefined

const currentOf = (state: PartySessionState) =>
  state.items[state.playback?.uid ?? '']

const mayTake = (state: PartySessionState, { resourceId }: MediaItem) => {
  const isQueued = Object.values(state.items).some(
    (item) => item.resourceId === resourceId
  )
  const mayPlace = isQueued || can(state, 'add')
  return mayPlace && (!state.playback?.uid || can(state, 'pick'))
}

const take = (item: MediaItem): void => {
  const state = partySessionStore.getState()
  const { resourceId } = item
  if (currentOf(state)?.resourceId === resourceId) return
  if (taking?.resourceId === resourceId && Date.now() < taking.until) return
  if (!mayTake(state, item)) return
  taking = { resourceId, until: Date.now() + TAKING_MS }
  putOn(item)
}

/** Puts `item` on for everybody as soon as the room's state is known. */
export const takePage = (
  item: MediaItem,
  isStillThere: () => boolean
): void => {
  const { code, isReady } = partySessionStore.getState()
  if (isReady) {
    take(item)
    return
  }
  const stop = partySessionStore.subscribe((state) => {
    if (state.code === code && !state.isReady) return
    stop()
    if (state.code === code && isStillThere()) take(item)
  })
}
