/**
 * Holds a warm engine's shared state back until it becomes audible.
 *
 * @module domains/player/engines/audio/warm-gate
 * @remarks
 * A warm engine loads its track 10-20 s before it plays, so the viewer may
 * pick Audio or Video in between. While held, the gate follows each such
 * choice and moves the silent engine to the new mode right away; a choice
 * made while it still loads is applied when it is published.
 */
import type { MusicChanges } from './changes-types'
import { onMusicPrefsChange } from './session'

/** Gate over the session and controls writes of one engine. */
export interface WarmGate {
  readonly isHeld: boolean
  hold(): void
  /** Releases the held session writes, then runs `onPublish`. */
  publish(): void
  /** Stops following the viewer's mode choices. */
  dispose(): void
}

/** Creates an open gate: a normal engine never closes it. */
export const createWarmGate = (
  changes: MusicChanges,
  onPublish: () => void,
  isLoading: () => boolean
): WarmGate => {
  let isHeld = false
  let wanted: 'audio' | 'video' | undefined
  let unsubscribe: (() => void) | undefined
  const apply = () => {
    // A switch still loading counts too: `change` cancels it when `wanted`
    // is the mode the engine plays now.
    if (wanted && (wanted !== changes.getMode() || changes.isSwitching()))
      void changes.change({ mode: wanted })
  }
  const dispose = () => {
    unsubscribe?.()
    unsubscribe = undefined
  }
  return {
    get isHeld() {
      return isHeld
    },
    hold() {
      isHeld = true
      changes.hold()
      wanted = undefined
      unsubscribe ??= onMusicPrefsChange(({ mode }) => {
        wanted = mode
        if (!isLoading()) apply()
      })
    },
    publish() {
      if (!isHeld) return
      isHeld = false
      dispose()
      changes.publish()
      onPublish()
      // A choice made while this engine was still loading.
      apply()
    },
    dispose,
  }
}
