/**
 * Frame loop: one render per presented video frame.
 *
 * @module domains/player/filters/frame-loop/service
 */

/** Abstraction over `requestVideoFrameCallback` so tests can fake it. */
export interface FrameClock {
  request(callback: (mediaTime: number) => void): number
  cancel(id: number): void
}

/** Options of `createFrameLoop`. */
export interface FrameLoopOptions {
  clock: FrameClock
  render: (mediaTime: number) => void
  /** Receives the milliseconds each render took. */
  onFrame?: (renderMs: number) => void
  now?: () => number
}

/** Controls returned by `createFrameLoop`. */
export interface FrameLoop {
  start(): void
  stop(): void
  /** Renders immediately, outside the clock (settings change, seek). */
  renderNow(): void
}

/** Creates a loop that re-arms itself after every presented frame. */
export function createFrameLoop(options: FrameLoopOptions): FrameLoop {
  const { clock, render, onFrame } = options
  const now = options.now ?? (() => performance.now())
  let handle: number | null = null
  let lastTime = 0
  let running = false

  const draw = (mediaTime: number) => {
    lastTime = mediaTime
    const started = now()
    render(mediaTime)
    onFrame?.(now() - started)
  }

  const arm = () => {
    handle = clock.request((mediaTime) => {
      handle = null
      draw(mediaTime)
      if (running && handle === null) arm()
    })
  }

  return {
    start() {
      running = true
      if (handle === null) arm()
    },
    stop() {
      running = false
      if (handle !== null) clock.cancel(handle)
      handle = null
    },
    renderNow() {
      draw(lastTime)
    },
  }
}
