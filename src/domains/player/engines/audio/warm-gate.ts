/**
 * Holds a warm engine's shared state back until it becomes audible.
 *
 * @module domains/player/engines/audio/warm-gate
 */
import type { MusicChanges } from './changes-types'
import { musicSessionStore, readMusicPrefs } from './session'
import type { MusicItem } from '@player/types'

/** Gate over the session and controls writes of one engine. */
export interface WarmGate {
  readonly isHeld: boolean
  hold(): void
  /** Releases the held session writes, then runs `onPublish`. */
  publish(): void
}

/** Creates an open gate: a normal engine never closes it. */
export const createWarmGate = (
  changes: MusicChanges,
  onPublish: () => void,
  getItem: () => MusicItem | undefined
): WarmGate => {
  let isHeld = false
  return {
    get isHeld() {
      return isHeld
    },
    hold() {
      isHeld = true
      changes.hold()
    },
    publish() {
      if (!isHeld) return
      isHeld = false
      changes.publish()
      onPublish()
      // The viewer may have switched mode while this engine warmed up.
      const { mode } = readMusicPrefs()
      const isOwnMode = getItem()?.payload.mode === 'video'
      if (!isOwnMode && mode !== musicSessionStore.getState().mode)
        void changes.change({ mode })
    },
  }
}
