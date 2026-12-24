/**
 * Tells the room this device has loaded what it is about to play.
 *
 * @module domains/party/session/say-ready
 */
import { localControls } from '@player/services/coordinator'
import {
  type EpisodeCut,
  episodeSessionStore,
} from '@player/engines/episode/session'
import { isSameCut } from '@player/services/room-session'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlaybackState } from '@player/types'
import { callParty } from './api'
import { SEEK_GAP_SECONDS } from './plan-sync'
import { selectMe } from './selectors'
import { partySessionStore } from './store'
import type { PartySessionState } from './types'

/** Said again in case the room is waiting for somebody slower. */
const AGAIN_MS = 2000
/** Longest a loaded episode waits for its version to be settled. */
const HOLD_MS = 6000

/** The item to report, once it could play here right away. */
export const readyUid = (
  { playback }: Pick<PartySessionState, 'playback'>,
  local: PlaybackState
): string | undefined => {
  if (playback?.status !== 'loading' || !playback.uid) return
  if (local.uid !== playback.uid || local.isLoading !== false) return
  if (local.status === 'loading' || local.status === 'error') return
  return playback.uid
}

/**
 * Whether this device plays the version the room starts with: the host waits
 * for theirs to be the reference, the others for having changed to it.
 */
export const isVersionSettled = (
  state: PartySessionState,
  cut: EpisodeCut | null
): boolean => {
  const { playback, items } = state
  if (items[playback?.uid ?? '']?.kind !== 'episode') return true
  const version = playback?.version
  if (!version) return selectMe(state)?.role !== 'host'
  if (cut?.uid !== playback.uid) return false
  return cut.isApart || isSameCut(cut.seconds, version.seconds)
}

/** @returns Whether this device had to move to where the room begins */
const goToStart = (): boolean => {
  const { playback, items } = partySessionStore.getState()
  if (!playback || items[playback.uid ?? '']?.kind === 'manga') return false
  const target = playback.positionAt.position
  const { position } = playerStore.getState().playback.positionAt
  if (Math.abs(target - position) <= SEEK_GAP_SECONDS) return false
  localControls.seek(target)
  return true
}

/** Starts watching; returns how to stop. */
export const startSayingReady = (): (() => void) => {
  let said = ''
  let moved = ''
  let held = { start: '', since: 0 }
  const run = () => {
    const state = partySessionStore.getState()
    const uid = readyUid(state, playerStore.getState().playback)
    const start = `${uid}|${state.playback?.positionAt.wallClock}`
    const key = uid ? `${start}|${state.playback?.version?.seconds}` : ''
    if (key === said) return
    const { cut } = episodeSessionStore.getState()
    if (uid && !isVersionSettled(state, cut)) {
      if (held.start !== start) held = { start, since: Date.now() }
      if (Date.now() - held.since < HOLD_MS) return
    }
    said = key
    // A start halfway: get there first, once, so nobody begins by buffering.
    if (uid && moved !== start && goToStart()) {
      moved = start
      return
    }
    if (uid) void callParty('POST', `/${state.code}/ready`, { uid })
  }
  const timer = setInterval(() => {
    said = ''
    run()
  }, AGAIN_MS)
  const stops = [
    partySessionStore.subscribe(run),
    playerStore.subscribe(run),
    episodeSessionStore.subscribe(run),
  ]
  return () => {
    clearInterval(timer)
    for (const stop of stops) stop()
  }
}
