/**
 * Drift detection for the anchor-positioned media layer.
 *
 * @module domains/player/components/MediaShell/layer-drift
 * @remarks
 * CSS anchor positioning is trusted by the layer sync, but some WebKit builds
 * accept the declarations and still place a fixed element against the wrong
 * scroll container. The layer then sits at a valid but wrong box that nothing
 * corrects. These pure helpers decide when the placed rect is far enough from
 * the dock for long enough to give up on the anchor and use JS placement.
 */

/** Largest per-edge difference (px) still treated as aligned. */
export const DRIFT_TOLERANCE_PX = 1

/** Consecutive drifted frames before the anchor is abandoned. */
export const DRIFT_FRAMES = 3

/** Rect fields compared by {@link hasDrifted}. */
export type DriftRect = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>

/** Frame counter state of {@link stepDrift}. */
export interface DriftState {
  frames: number
  latched: boolean
  /** Where the dock was on the last observed frame. */
  dock?: DriftRect
}

/** Initial state: aligned, not latched. */
export const INITIAL_DRIFT: DriftState = { frames: 0, latched: false }

/** Whether any edge or size of `placed` differs from `expected` by more than `tolerance`. */
export const hasDrifted = (
  placed: DriftRect,
  expected: DriftRect,
  tolerance: number = DRIFT_TOLERANCE_PX
): boolean =>
  Math.abs(placed.left - expected.left) > tolerance ||
  Math.abs(placed.top - expected.top) > tolerance ||
  Math.abs(placed.width - expected.width) > tolerance ||
  Math.abs(placed.height - expected.height) > tolerance

/**
 * Advances the counter by one observed frame.
 *
 * @remarks A latched state stays latched; an aligned frame resets the count.
 */
export const stepDrift = (
  state: DriftState,
  isDrifted: boolean,
  limit: number = DRIFT_FRAMES
): DriftState => {
  if (state.latched) return state
  if (!isDrifted) return state.frames === 0 ? state : INITIAL_DRIFT
  const frames = state.frames + 1
  return { frames, latched: frames >= limit }
}

/**
 * Observes one frame: `placed` is the layer's rect, `dock` its target's.
 *
 * @remarks
 * While the page scrolls, the anchored layer's rect read inside a frame is the
 * previous frame's, although the browser paints it in place. Only a dock at
 * rest can prove a real drift; counting the moving frames abandoned a working
 * anchor and left the video trailing behind every later scroll.
 */
export const observeDrift = (
  state: DriftState,
  placed: DriftRect,
  dock: DriftRect
): DriftState => {
  const isAtRest = state.dock !== undefined && !hasDrifted(state.dock, dock, 0)
  return { ...stepDrift(state, isAtRest && hasDrifted(placed, dock)), dock }
}
