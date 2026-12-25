/**
 * Keeps this device on the room's second.
 *
 * @module domains/party/session/sync-loop
 */
import type { PartyPlaybackState } from '@party/schemas'
import { localControls } from '@player/services/coordinator'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlaybackState } from '@player/types'
import { getPositionAt } from '@player/utils/playback-position'
import { planSync } from './plan-sync'
import { roomPosition } from './player-bridge'
import { adjustLead } from './seek-lead'
import { partySessionStore } from './store'

const TICK_MS = 1000
/** A jump has to buffer before the gap means anything again. */
const SEEK_REST_MS = 4000
/** Gap from which the room's page says "Catching up". */
const VISIBLE_GAP_SECONDS = 0.3
/** The media reports its second several times per second while it moves. */
const STALLED_AFTER_MS = 2000

const report = (change: { isCatchingUp: boolean; isHeld: boolean }) => {
  const state = partySessionStore.getState()
  if (
    state.isCatchingUp !== change.isCatchingUp ||
    state.isHeld !== change.isHeld
  )
    partySessionStore.setState(change)
}

/** Starts the loop; returns how to stop it. */
export const startSyncLoop = (now: () => number = Date.now) => {
  let restUntil = 0
  let isNudging = false
  /** Seconds a seek has to land ahead of the room to pay for buffering. */
  let lead = 0
  /** A seek happened and its result has not been measured yet. */
  let isSeekPending = false

  const stopNudge = (rate: number) => {
    if (isNudging) localControls.nudge?.(rate)
    isNudging = false
  }

  const follow = (
    playback: PartyPlaybackState,
    local: PlaybackState,
    canNudge: boolean
  ) => {
    const gap = roomPosition(playback) - getPositionAt(local, now())
    // Between reports the position is assumed to advance, which hides a video
    // that stopped to load.
    const isStalled = now() - local.positionAt.wallClock > STALLED_AFTER_MS
    if (isStalled) {
      // The gap is extrapolated, so it says nothing; a seek would only restart
      // the buffering.
      stopNudge(playback.rate)
      return report({ isCatchingUp: true, isHeld: false })
    }
    if (isSeekPending && now() >= restUntil) {
      lead = adjustLead(lead, gap)
      isSeekPending = false
    }
    const step = planSync({
      gap,
      rate: playback.rate,
      isNudging,
      canNudge,
    })
    report({
      isCatchingUp: Math.abs(gap) > VISIBLE_GAP_SECONDS,
      isHeld: false,
    })
    if (step.type === 'seek') {
      stopNudge(playback.rate)
      if (now() < restUntil) return
      restUntil = now() + SEEK_REST_MS
      isSeekPending = true
      localControls.seek(roomPosition(playback) + lead * playback.rate)
    } else if (step.type === 'nudge') {
      isNudging = true
      localControls.nudge?.(step.rate)
    } else stopNudge(playback.rate)
  }

  const tick = () => {
    const { playback, items } = partySessionStore.getState()
    const { playback: local } = playerStore.getState()
    const kind = items[playback?.uid ?? '']?.kind
    if (
      playback?.status !== 'playing' ||
      kind === 'manga' ||
      local.uid !== playback.uid
    )
      return report({ isCatchingUp: false, isHeld: false })
    if (local.status === 'playing')
      return follow(playback, local, kind !== 'trailer')
    const isLoading = local.status === 'loading' || !!local.isLoading
    report({
      isCatchingUp: isLoading,
      isHeld: !isLoading && local.status === 'paused',
    })
  }

  const timer = setInterval(tick, TICK_MS)
  return () => clearInterval(timer)
}
