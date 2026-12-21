/**
 * Folds YouTube `info` payloads into engine snapshots.
 *
 * @module domains/player/engines/youtube/snapshot
 */
import type { EngineEvent, EngineSnapshot, TrailerItem } from '@player/types'
import { readDetails } from './details'
import { toStatus } from './protocol'
import { TRAILER_ERROR_EVENT } from './constants'
import type { YouTubeInfo, YouTubeMessage } from './types'

/** Snapshot of an engine with nothing loaded. */
export const EMPTY_SNAPSHOT: EngineSnapshot = {
  position: 0,
  duration: 0,
  buffered: 0,
  status: 'idle',
}

/**
 * Applies `info` to `previous`.
 *
 * @returns The next snapshot and the events the change implies.
 */
export const applyInfo = (
  previous: EngineSnapshot,
  info: YouTubeInfo
): { snapshot: EngineSnapshot; events: EngineEvent[] } => {
  const { currentTime, duration, playerState, videoLoadedFraction } = info
  const nextDuration = duration && duration > 0 ? duration : previous.duration
  const status = playerState === undefined ? undefined : toStatus(playerState)
  const details = readDetails(previous, info)
  const snapshot: EngineSnapshot = {
    ...previous,
    ...details,
    position: currentTime ?? previous.position,
    duration: nextDuration,
    buffered:
      videoLoadedFraction === undefined
        ? previous.buffered
        : videoLoadedFraction * nextDuration,
    ...(status && { status }),
  }
  const events: EngineEvent[] = []
  if (currentTime !== undefined && currentTime !== previous.position) {
    events.push({ type: 'timeupdate' })
  }
  if (status === 'ended' && previous.status !== 'ended') {
    events.push({ type: 'ended' })
  }
  if (details) events.push({ type: 'infochange' })
  return { snapshot, events }
}

/** Snapshot of a trailer that is loaded but whose iframe does not exist yet. */
export const createLoadedSnapshot = (
  item: TrailerItem,
  startAt: number
): EngineSnapshot => ({
  ...EMPTY_SNAPSHOT,
  position: startAt,
  duration: item.durationSeconds ?? 0,
  status: 'ready',
})

/**
 * Folds one frame message into the snapshot: `ready` announces readiness,
 * `info` is applied, anything else is a trailer error.
 */
export const applyMessage = (
  previous: EngineSnapshot,
  message: YouTubeMessage
): { snapshot: EngineSnapshot; events: EngineEvent[] } => {
  if (message.type === 'ready') {
    return { snapshot: previous, events: [{ type: 'ready' }] }
  }
  if (message.type === 'info') return applyInfo(previous, message.info)
  return {
    snapshot: {
      ...previous,
      status: 'error',
      error: TRAILER_ERROR_EVENT.message,
    },
    events: [TRAILER_ERROR_EVENT],
  }
}
