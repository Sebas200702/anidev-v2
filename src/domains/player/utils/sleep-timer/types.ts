/**
 * Types of the sleep timer.
 *
 * @module domains/player/utils/sleep-timer/types
 */

/** What the sleep timer waits for. */
export type SleepMode =
  /** Pause at a wall-clock instant (`Date.now()` scale). */
  | { kind: 'time'; endsAt: number }
  /** Pause when the current track ends. */
  | { kind: 'track' }
  /** Pause when the last track of the queue ends. */
  | { kind: 'queue' }

/** What the user picks in the "Apagar en" / "Al llegar a" menu. */
export type SleepChoice =
  | { kind: 'time'; minutes: number }
  | { kind: 'track' }
  | { kind: 'queue' }

/** Where a running timer is. */
export type SleepPhase = 'running' | 'warning' | 'fading' | 'done'

/** Derived view of a timer at one instant. */
export interface SleepStatus {
  phase: SleepPhase
  /** Milliseconds left; `undefined` for the end-of-track and end-of-queue modes. */
  remainingMs?: number
  /** Output volume multiplier, 0-1 (below 1 only while fading). */
  gain: number
}
