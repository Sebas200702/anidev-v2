/**
 * Pure helpers of the music engine.
 *
 * @module domains/player/engines/audio/helpers
 */
import type { EngineSnapshot, EngineStatus, MusicItem } from '@player/types'
import { buildMusicSourceUrl } from '@player/utils/music-source'

/** Finite, non-negative seconds (`NaN` while metadata is missing becomes 0). */
const toSeconds = (value: number): number =>
  Number.isFinite(value) && value > 0 ? value : 0

/** Engine status derived from the element's flags. */
const getElementStatus = (
  element: Pick<HTMLMediaElement, 'paused' | 'ended' | 'error'>,
  isLoading: boolean
): EngineStatus => {
  if (element.error) return 'error'
  if (isLoading) return 'loading'
  if (element.ended) return 'ended'
  return element.paused ? 'paused' : 'playing'
}

/** Seconds of media buffered ahead of the start (end of the last range). */
const getBufferedEnd = (element: Pick<HTMLMediaElement, 'buffered'>) => {
  const { buffered } = element
  return buffered.length > 0 ? buffered.end(buffered.length - 1) : 0
}

/** Native video element of the video mode (static file, no HLS). */
export const createVideoElement = (): HTMLVideoElement => {
  const video = document.createElement('video')
  video.preload = 'auto'
  video.playsInline = true
  // Stacked and transparent until its first frame, so a crossfade dissolves
  // one picture into the next instead of flashing a dark box.
  video.className = 'absolute inset-0 size-full object-contain'
  return video
}

/**
 * Gives `video` the surface background only while it has a frame: dark
 * letterboxing, yet transparent while a crossfading track has not painted.
 */
export const backOnceItPaints = (video: HTMLVideoElement) => {
  const back = () => video.classList.add('bg-surface')
  video.addEventListener('loadeddata', back)
  video.addEventListener('canplay', back)
  video.addEventListener('emptied', () => video.classList.remove('bg-surface'))
}

/** `localStorage`, or `undefined` when the browser blocks it. */
export const getStorage = () => {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

/** Proxy URL of an item in `mode` (its own mode by default). */
export const getItemUrl = ({ payload }: MusicItem, mode = payload.mode) =>
  buildMusicSourceUrl({ ...payload, mode })

/** Snapshot of the playing element. */
export const readSnapshot = (
  element: HTMLMediaElement,
  isLoading: boolean
): EngineSnapshot => ({
  position: toSeconds(element.currentTime),
  duration: toSeconds(element.duration),
  buffered: getBufferedEnd(element),
  status: getElementStatus(element, isLoading),
})

/** Stops `element` from buffering: drops its source. */
export const unloadElement = (element: HTMLMediaElement) => {
  element.pause()
  element.removeAttribute('src')
  element.load()
}
