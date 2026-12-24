/**
 * Tells the room which version of the episode this device plays.
 *
 * @module domains/party/session/say-version
 * @remarks
 * Only said when the room can use it: the host's before it starts, anybody's
 * when it started without one, and the host's again when nothing of that
 * length plays any more. The server has the last word.
 */
import {
  type EpisodeCut,
  episodeSessionStore,
} from '@player/engines/episode/session'
import { callParty } from './api'
import { selectMe } from './selectors'
import { partySessionStore } from './store'
import type { PartySessionState } from './types'

/** Said again in case it did not get there. */
const AGAIN_MS = 2000

/** What to send, nothing when the room does not need it from here. */
export const versionToSay = (
  state: PartySessionState,
  cut: EpisodeCut | null
) => {
  const { playback } = state
  if (!playback?.uid || cut?.uid !== playback.uid) return undefined
  const { uid, key, seconds, isApart } = cut
  const isHost = selectMe(state)?.role === 'host'
  if (playback.version)
    return isHost && isApart
      ? { uid, key, seconds, isReplacing: true }
      : undefined
  if (!isHost && playback.status === 'loading') return undefined
  return { uid, key, seconds }
}

/** Starts watching; returns how to stop. */
export const startSayingVersion = (): (() => void) => {
  let said = ''
  const run = () => {
    const state = partySessionStore.getState()
    const version = versionToSay(state, episodeSessionStore.getState().cut)
    const key = version ? JSON.stringify(version) : ''
    if (key === said) return
    said = key
    if (version) void callParty('POST', `/${state.code}/version`, version)
  }
  const timer = setInterval(() => {
    said = ''
    run()
  }, AGAIN_MS)
  const stops = [
    partySessionStore.subscribe(run),
    episodeSessionStore.subscribe(run),
  ]
  return () => {
    clearInterval(timer)
    for (const stop of stops) stop()
  }
}
