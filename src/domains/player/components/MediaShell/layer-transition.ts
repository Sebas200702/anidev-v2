/**
 * Fade-snap-fade timeline for the media layer's mode changes.
 *
 * @module domains/player/components/MediaShell/layer-transition
 * @remarks
 * Animating the layer's box between the dock and the mini corner shows it
 * stuck at the old rect while it resizes. Instead the layer fades out in
 * place (`fading-out`), snaps to the new target while fully invisible
 * (`snapping`, no transitions) and fades in there (`fading-in`). Only opacity
 * moves while the layer is visible, and the media inside is never touched.
 * Flipping back during the fade-out cancels it (the shown mode never
 * changed); later flips wait for a minimum dwell so scroll jitter around the
 * dock threshold cannot flicker. Transitions to `hidden` and reduced motion
 * swap instantly. Timeouts drive it, never `transitionend`.
 *
 * `leave()` is the route-swap shortcut: a docked layer fades out at once (no
 * dwell) and waits invisible for the next page's mode, so the old dock rect
 * never stays on screen over the new page.
 */
import type { LayerMode } from '@player/types'

/** Phase of the layer. */
export type LayerPhase = 'steady' | 'fading-out' | 'snapping' | 'fading-in'

/** What the layer currently shows and which phase it is in. */
export interface LayerTransitionState {
  shown: LayerMode
  phase: LayerPhase
}

/** Fade-out length. */
export const FADE_OUT_MS = 140
/** Invisible hold so the snap is committed before the fade-in starts. */
export const SNAP_MS = 48

/** Fade-in length. */
export const FADE_IN_MS = 180

/** Steady time required before the next transition may start. */
export const MIN_DWELL_MS = 250

/** Longest invisible wait for the next page. */
export const LEAVE_TIMEOUT_MS = 2000

/** Options of {@link createLayerTransition}. */
export interface LayerTransitionOptions {
  initial: LayerMode
  onChange: (state: LayerTransitionState) => void
  isReducedMotion?: () => boolean
}

/** Controller; `request` takes the mode the store wants. */
export interface LayerTransition {
  state(): LayerTransitionState
  request(mode: LayerMode): void
  /** A route swap starts: hide a docked layer until the next mode arrives. */
  leave(): void
  dispose(): void
}

/** Creates the controller for a layer that starts steady in `initial`. */
export const createLayerTransition = ({
  initial,
  onChange,
  isReducedMotion = () => false,
}: LayerTransitionOptions): LayerTransition => {
  let current: LayerTransitionState = { shown: initial, phase: 'steady' }
  let wanted: LayerMode = initial
  let steadySince = Number.NEGATIVE_INFINITY
  let timer: ReturnType<typeof setTimeout> | undefined
  let isLeaving = false
  const go = (next: LayerTransitionState) => {
    current = next
    if (next.phase === 'steady') steadySince = Date.now()
    onChange(next)
  }
  const after = (ms: number, run: () => void) => {
    clearTimeout(timer)
    timer = setTimeout(run, ms)
  }
  const fadeIn = () => {
    go({ shown: current.shown, phase: 'fading-in' })
    after(FADE_IN_MS, settle)
  }
  const snap = () => {
    isLeaving = false
    go({ shown: wanted, phase: 'snapping' })
    after(SNAP_MS, fadeIn)
  }
  const fadeOut = () => {
    go({ shown: current.shown, phase: 'fading-out' })
    after(FADE_OUT_MS, () => {
      if (isLeaving && wanted === current.shown) return hold()
      return wanted === current.shown ? fadeIn() : snap()
    })
  }
  const hold = () => {
    go({ shown: current.shown, phase: 'snapping' })
    after(LEAVE_TIMEOUT_MS, () => {
      isLeaving = false
      fadeIn()
    })
  }
  const settle = () => {
    go({ shown: current.shown, phase: 'steady' })
    if (wanted !== current.shown) schedule()
  }
  const swap = (): void => {
    clearTimeout(timer)
    go({ shown: wanted, phase: 'steady' })
  }
  const schedule = () => {
    const wait = Math.max(0, MIN_DWELL_MS - (Date.now() - steadySince))
    if (wait === 0) return begin()
    after(wait, begin)
  }
  const begin = () => {
    if (wanted === current.shown) return
    if (isReducedMotion() || wanted === 'hidden' || current.shown === 'hidden')
      return wanted === 'hidden' || isReducedMotion() ? swap() : snap()
    fadeOut()
  }
  return {
    state: () => current,
    leave() {
      const { shown, phase } = current
      if (shown !== 'docked' || isReducedMotion()) return
      if (phase !== 'steady' && phase !== 'fading-in') return
      isLeaving = true
      fadeOut()
    },
    request(mode) {
      wanted = mode
      if (isLeaving) {
        // Held invisible: the new page's mode lands without a dwell.
        if (current.phase === 'snapping') snap()
        return
      }
      if (current.phase === 'fading-out' && mode === current.shown) {
        clearTimeout(timer)
        return fadeIn()
      }
      if (current.phase !== 'steady') return
      if (mode === current.shown) return clearTimeout(timer)
      if (isReducedMotion() || mode === 'hidden') return swap()
      schedule()
    },
    dispose: () => clearTimeout(timer),
  }
}
