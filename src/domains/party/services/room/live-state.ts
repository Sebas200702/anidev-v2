/**
 * Lifecycle of a room's live state (playback + queue) in Dragonfly.
 *
 * @module domains/party/services/room/live-state
 */
import { playbackStateStore } from '@party/cache/playback-state'
import { queueStateStore } from '@party/cache/queue-state'

/** Drops both live keys of a room that closed. */
export const clearLiveState = async (code: string): Promise<void> => {
  await Promise.all([
    playbackStateStore.clear(code),
    queueStateStore.clear(code),
  ])
}

/**
 * Pushes both keys' expiry forward so a room that is alive but quiet keeps its
 * state. Best-effort: a failure must never fail the member's heartbeat.
 */
export const touchLiveState = async (code: string): Promise<void> => {
  await Promise.allSettled([
    playbackStateStore.touch(code),
    queueStateStore.touch(code),
  ])
}
