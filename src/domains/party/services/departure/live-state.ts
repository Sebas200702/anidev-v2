/**
 * Lifecycle of a room's live state (playback, queue and chat) in Dragonfly.
 *
 * @module domains/party/services/departure/live-state
 */
import { chatLogStore } from '@party/cache/chat-log'
import { playbackStateStore } from '@party/cache/playback-state'
import { queueStateStore } from '@party/cache/queue-state'

/** Drops every live key of a room that closed. */
export const clearLiveState = async (code: string): Promise<void> => {
  await Promise.all([
    playbackStateStore.clear(code),
    queueStateStore.clear(code),
    chatLogStore.clear(code),
  ])
}

/**
 * Pushes every key's expiry forward so a room that is alive but quiet keeps its
 * state. Best-effort: a failure must never fail the member's heartbeat.
 */
export const touchLiveState = async (code: string): Promise<void> => {
  await Promise.allSettled([
    playbackStateStore.touch(code),
    queueStateStore.touch(code),
    chatLogStore.touch(code),
  ])
}
