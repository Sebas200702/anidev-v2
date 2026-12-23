/**
 * Tells the room this device has loaded what it is about to play.
 *
 * @module domains/party/session/say-ready
 */
import { localControls } from '@player/services/coordinator'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlaybackState } from '@player/types'
import { callParty } from './api'
import { SEEK_GAP_SECONDS } from './plan-sync'
import { partySessionStore } from './store'
import type { PartySessionState } from './types'

/** Said again in case the room is waiting for somebody slower. */
const AGAIN_MS = 2000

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
  const run = () => {
    const state = partySessionStore.getState()
    const uid = readyUid(state, playerStore.getState().playback)
    const key = uid ? `${uid}|${state.playback?.positionAt.wallClock}` : ''
    if (key === said) return
    said = key
    // A start halfway: get there first, once, so nobody begins by buffering.
    if (uid && moved !== key && goToStart()) {
      moved = key
      return
    }
    if (uid) void callParty('POST', `/${state.code}/ready`, { uid })
  }
  const timer = setInterval(() => {
    said = ''
    run()
  }, AGAIN_MS)
  const stops = [partySessionStore.subscribe(run), playerStore.subscribe(run)]
  return () => {
    clearInterval(timer)
    for (const stop of stops) stop()
  }
}
