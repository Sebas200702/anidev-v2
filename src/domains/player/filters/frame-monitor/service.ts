/**
 * Frame-time monitor: slow-window warnings and opt-in auto-disable.
 *
 * @module domains/player/filters/frame-monitor/service
 */
import {
  DEFAULT_FRAME_INTERVAL_MS,
  FRAME_WINDOW,
  SLOW_FRAME_SHARE,
  SLOW_WINDOWS_TO_DISABLE,
} from '@player/filters/constants'

/** Options of `createFrameMonitor`. */
export interface FrameMonitorOptions {
  /** Time between video frames, in ms. */
  intervalMs?: number
  window?: number
  slowWindows?: number
  /** Only `true` when the user allowed the pipeline to turn itself off. */
  autoDisable?: boolean
  onSlow?: (averageMs: number) => void
  onDisable?: () => void
}

/** Controls returned by `createFrameMonitor`. */
export interface FrameMonitor {
  /** Records the render time of one frame. */
  record(renderMs: number): void
  /** Average of the most recent frames, in ms. */
  average(): number
}

/** Creates a monitor that judges the render time once per full window. */
export function createFrameMonitor(
  options: FrameMonitorOptions = {}
): FrameMonitor {
  const interval = options.intervalMs ?? DEFAULT_FRAME_INTERVAL_MS
  const size = options.window ?? FRAME_WINDOW
  const limit = options.slowWindows ?? SLOW_WINDOWS_TO_DISABLE
  const budget = interval * SLOW_FRAME_SHARE
  const samples: number[] = []
  let count = 0
  let slowStreak = 0

  const average = () =>
    samples.length ? samples.reduce((a, b) => a + b, 0) / samples.length : 0

  return {
    average,
    record(renderMs) {
      samples.push(renderMs)
      if (samples.length > size) samples.shift()
      count += 1
      if (count % size !== 0) return
      const avg = average()
      if (avg <= budget) {
        slowStreak = 0
        return
      }
      slowStreak += 1
      options.onSlow?.(avg)
      if (options.autoDisable && slowStreak >= limit) {
        slowStreak = 0
        options.onDisable?.()
      }
    },
  }
}
