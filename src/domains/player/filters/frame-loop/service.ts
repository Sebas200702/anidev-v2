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
  /**
   * Draws a frame. A promise means the GPU is still working: no other frame
   * is drawn until it settles, so a slow device drops frames instead of
   * queueing them.
   */
  render: (mediaTime: number) => void | Promise<void>
  /** Receives the milliseconds each render took, GPU work included. */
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
  let busy = false
  let missed = false

  const draw = (mediaTime: number) => {
    lastTime = mediaTime
    if (busy) {
      missed = true
      return
    }
    const started = now()
    const work = render(mediaTime)
    if (!work) {
      onFrame?.(now() - started)
      return
    }
    busy = true
    void work.then(() => {
      busy = false
      onFrame?.(now() - started)
      // The newest frame still has to reach the screen, e.g. when paused.
      const isBehind = missed && running
      missed = false
      if (isBehind) draw(lastTime)
    })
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
