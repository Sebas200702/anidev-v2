/**
 * Test helper: makes a video fail every attempt of a switch.
 *
 * @module domains/player/__tests__/engines/audio/fail-video
 */
import { VIDEO_LOAD_RETRY_DELAYS_MS } from '@player/engines/audio/constants'
import { vi } from 'vitest'

/** Emits an `error` per attempt, waiting out each retry delay (fake timers). */
export const failEveryAttempt = async (element: {
  emit: (type: string) => void
}) => {
  element.emit('error')
  for (const delay of VIDEO_LOAD_RETRY_DELAYS_MS) {
    await vi.advanceTimersByTimeAsync(delay + 1)
    element.emit('error')
  }
}
