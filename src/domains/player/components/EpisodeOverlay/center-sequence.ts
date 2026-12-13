/**
 * Timeline of the centered play button.
 *
 * @module domains/player/components/EpisodeOverlay/center-sequence
 * @remarks
 * One continuous element: while paused it is `visible`; when playback
 * starts it stays `morph`ed (glyph swapped, fully visible), then `leaving`
 * (fading, not clickable) and finally `hidden`. Any flip back to paused
 * cancels the sequence and shows it again, so rapid toggles never leave a
 * stuck or doubled button. Timeouts drive it (no dependence on
 * `transitionend`, which never fires under reduced motion).
 */

/** Phase of the button. */
export type CenterPhase = 'visible' | 'morph' | 'leaving' | 'hidden'

/** Glyph swap (120 ms) plus the hold (250 ms) before fading out. */
export const MORPH_MS = 370

/** Fade-out length. */
export const LEAVE_MS = 200

/** Sequence controller; `onChange` receives every new phase. */
export interface CenterSequence {
  phase(): CenterPhase
  setPaused(isPaused: boolean): void
  dispose(): void
}

/** Creates the controller for an item that starts `isPaused`. */
export const createCenterSequence = (
  isPaused: boolean,
  onChange: (phase: CenterPhase) => void
): CenterSequence => {
  let paused = isPaused
  let current: CenterPhase = isPaused ? 'visible' : 'hidden'
  let timer: ReturnType<typeof setTimeout> | undefined
  const go = (next: CenterPhase) => {
    current = next
    onChange(next)
  }
  const clear = () => clearTimeout(timer)
  return {
    phase: () => current,
    setPaused(next) {
      if (next === paused) return
      paused = next
      clear()
      if (next) return go('visible')
      go('morph')
      timer = setTimeout(() => {
        go('leaving')
        timer = setTimeout(() => go('hidden'), LEAVE_MS)
      }, MORPH_MS)
    },
    dispose: clear,
  }
}
