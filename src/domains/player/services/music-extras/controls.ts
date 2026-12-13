/**
 * Sleep timer and A-B loop commands the surfaces call.
 *
 * @module domains/player/services/music-extras/controls
 * @remarks
 * Same pattern as `playbackControls`: a stable facade over the coordinator the
 * shell started, a no-op before it exists. Kept apart from `PlaybackControls`
 * so those stay the generic transport.
 */
import type { SleepChoice } from '@player/utils/sleep-timer'

/** Imperative actions of the music extras. */
export interface ExtrasControls {
  /** Starts the sleep timer: after a time, at the end of the track or of the queue. */
  setSleep(choice: SleepChoice): void
  /** Cancels the sleep timer and restores the volume. */
  cancelSleep(): void
  /** A-B loop, three clicks: marks A, marks B (loop on), clears. */
  markLoop(): void
  /** Sets loop marker A or B at the playhead (`Alt+[` / `Alt+]`). */
  setLoopPoint(point: 'a' | 'b'): void
  /** Clears the A-B loop. */
  clearLoop(): void
}

let active: ExtrasControls | undefined

/** Installs (or clears) the controls the shell's coordinator exposes. */
export const setActiveExtrasControls = (
  controls: ExtrasControls | undefined
) => {
  active = controls
}

/** Stable facade over the active coordinator. */
export const musicExtrasControls: ExtrasControls = {
  setSleep: (choice) => active?.setSleep(choice),
  cancelSleep: () => active?.cancelSleep(),
  markLoop: () => active?.markLoop(),
  setLoopPoint: (point) => active?.setLoopPoint(point),
  clearLoop: () => active?.clearLoop(),
}
