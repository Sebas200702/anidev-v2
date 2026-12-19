/**
 * Where an engine writes the music session.
 *
 * @module domains/player/engines/audio/session-sink
 * @remarks
 * The session store is a singleton read by the docked surfaces, so only the
 * audible engine may write it. A warm engine (loaded ahead for a gapless or
 * crossfade hand-over) is held: its writes are kept aside and applied by
 * `publish()` once it takes over.
 */
import {
  patchMusicSession,
  resetMusicSession,
  type MusicSession,
} from './session'

/** Write access to the session on behalf of one engine. */
export interface SessionSink {
  patch(change: Partial<MusicSession>): void
  /** Starts the session of a new track. */
  reset(): void
  /** Keeps further writes aside until `publish`. */
  hold(): void
  /** Applies what was held onto the session; no-op when not held. */
  publish(): void
}

/** Creates a sink that writes straight to the store until held. */
export const createSessionSink = (): SessionSink => {
  let isHeld = false
  let kept: Partial<MusicSession> = {}
  return {
    patch(change) {
      if (isHeld) kept = { ...kept, ...change }
      else patchMusicSession(change)
    },
    reset() {
      if (isHeld) kept = {}
      else resetMusicSession()
    },
    hold() {
      isHeld = true
      kept = {}
    },
    publish() {
      if (!isHeld) return
      isHeld = false
      resetMusicSession()
      patchMusicSession(kept)
      kept = {}
    },
  }
}
