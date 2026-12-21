/**
 * Playback diagnostics of the lab: which rendition and decoder size the
 * hashed frames come from. Shown in the stats and exported with the results.
 *
 * @module domains/search/components/scene-hash-lab/lab-diagnostics
 */
import type Hls from 'hls.js'
import type { CaptureMode } from '@lib/scene-capture'

/** Snapshot exported with the results JSON. */
export interface Diagnostics {
  level: { index: number; height: number; bitrate: number } | null
  levelCount: number
  levelSwitches: number
  videoWidth: number
  videoHeight: number
  captureMode: CaptureMode
  rendition: string
  sampler: 'requestVideoFrameCallback' | 'timer'
  userAgent: string
  devicePixelRatio: number
}

/** Reads the current diagnostics. */
export const readDiagnostics = (
  video: HTMLVideoElement,
  hls: Hls | null,
  switches: number,
  captureMode: CaptureMode,
  rendition: string
): Diagnostics => {
  const lv = hls && hls.currentLevel >= 0 ? hls.levels[hls.currentLevel] : null
  return {
    level: lv
      ? {
          index: hls?.currentLevel ?? -1,
          height: lv.height,
          bitrate: lv.bitrate,
        }
      : null,
    levelCount: hls?.levels.length ?? 0,
    levelSwitches: switches,
    videoWidth: video.videoWidth,
    videoHeight: video.videoHeight,
    captureMode,
    rendition,
    sampler:
      typeof video.requestVideoFrameCallback === 'function'
        ? 'requestVideoFrameCallback'
        : 'timer',
    userAgent: navigator.userAgent,
    devicePixelRatio: window.devicePixelRatio,
  }
}

/** Text of each `data-stat` diagnostic line. */
export const diagnosticLines = (d: Diagnostics): Record<string, string> => ({
  level: d.level
    ? `#${d.level.index} ${d.level.height}p ${Math.round(d.level.bitrate / 1000)} kbps (of ${d.levelCount}), ${d.levelSwitches} switches`
    : `no hls level (${d.levelCount} levels), ${d.levelSwitches} switches`,
  'video-size': `${d.videoWidth}x${d.videoHeight} @ dpr ${d.devicePixelRatio}`,
  'capture-mode': `${d.captureMode}, rendition ${d.rendition}, ${d.sampler}`,
  'user-agent': d.userAgent,
})
