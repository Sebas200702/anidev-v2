/**
 * Live performance figures of the video enhancement.
 *
 * @module domains/player/services/enhance/stats
 * @remarks
 * Reads a one-second sliding window twice a second, also while paused, so
 * the overlay never shows a stale rate.
 */
import { NOMINAL_FPS, STATS_INTERVAL_MS, STATS_WINDOW_MS } from './constants'

/** What the performance overlay shows. */
export interface EnhanceStats {
  /** Enhanced frames drawn per second. */
  fps: number
  /** Frames per second the video itself is playing at. */
  videoFps: number
  /** Average and worst time from a frame arriving to the GPU finishing it. */
  latencyMs: number
  worstMs: number
  /** Share of the time between two video frames the work takes, in percent. */
  load: number
  source: string
  output: string
}

/** Dependencies of {@link createStatsMeter}. */
export interface StatsMeterDeps {
  video: Pick<
    HTMLVideoElement,
    'videoWidth' | 'videoHeight' | 'getVideoPlaybackQuality'
  >
  canvas: () => { width: number; height: number } | undefined
  onStats: (stats: EnhanceStats) => void
  now?: () => number
}

/** Controls returned by {@link createStatsMeter}. */
export interface StatsMeter {
  /** Adds the time one frame took; ignored while stopped. */
  record(ms: number): void
  start(): void
  stop(): void
}

interface Sample {
  at: number
  value: number
}

/** Events per second over the span the samples really cover. */
const rate = (count: number, spanMs: number): number =>
  spanMs > 0 ? (count * 1000) / spanMs : 0

/** Creates the meter of one video. */
export function createStatsMeter(deps: StatsMeterDeps): StatsMeter {
  const now = deps.now ?? (() => performance.now())
  let timer: ReturnType<typeof setInterval> | undefined
  let frames: Sample[] = []
  let played: Sample[] = []
  let startedAt = 0
  let fullRate = 0

  const playedFrames = () => {
    const quality = deps.video.getVideoPlaybackQuality?.()
    return quality ? quality.totalVideoFrames - quality.droppedVideoFrames : 0
  }

  const publish = () => {
    const at = now()
    const isRecent = (sample: Sample) => at - sample.at <= STATS_WINDOW_MS
    frames = frames.filter(isRecent)
    const [oldest] = played
    const total = playedFrames()
    played = [...played.filter(isRecent), { at, value: total }]
    const times = frames.map((frame) => frame.value)
    const latencyMs = times.length
      ? times.reduce((a, b) => a + b, 0) / times.length
      : 0
    const videoFps = Math.max(0, rate(total - oldest.value, at - oldest.at))
    // A struggling GPU slows the video too: compare with its best rate.
    fullRate = Math.max(fullRate, NOMINAL_FPS, videoFps)
    const canvas = deps.canvas()
    deps.onStats({
      fps: rate(frames.length, Math.min(STATS_WINDOW_MS, at - startedAt)),
      videoFps,
      latencyMs,
      worstMs: Math.max(0, ...times),
      load: (latencyMs * fullRate) / 10,
      source: `${deps.video.videoWidth}×${deps.video.videoHeight}`,
      output: canvas ? `${canvas.width}×${canvas.height}` : '',
    })
  }

  return {
    record(ms) {
      if (timer !== undefined) frames.push({ at: now(), value: ms })
    },
    start() {
      if (timer !== undefined) return
      startedAt = now()
      frames = []
      fullRate = 0
      played = [{ at: startedAt, value: playedFrames() }]
      timer = setInterval(publish, STATS_INTERVAL_MS)
    },
    stop() {
      clearInterval(timer)
      timer = undefined
    },
  }
}
