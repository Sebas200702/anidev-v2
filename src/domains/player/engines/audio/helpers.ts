/**
 * Pure helpers of the music engine.
 *
 * @module domains/player/engines/audio/helpers
 */
import type { EngineSnapshot, EngineStatus, MusicItem } from '@player/types'
import { buildMusicSourceUrl } from '@player/utils/music-source'

/** Finite, non-negative seconds (`NaN` while metadata is missing becomes 0). */
export const toSeconds = (value: number): number =>
  Number.isFinite(value) && value > 0 ? value : 0

/** Engine status derived from the element's flags. */
export const getElementStatus = (
  element: Pick<HTMLMediaElement, 'paused' | 'ended' | 'error'>,
  isLoading: boolean
): EngineStatus => {
  if (element.error) return 'error'
  if (isLoading) return 'loading'
  if (element.ended) return 'ended'
  return element.paused ? 'paused' : 'playing'
}

/** Seconds of media buffered ahead of the start (end of the last range). */
export const getBufferedEnd = (element: Pick<HTMLMediaElement, 'buffered'>) => {
  const { buffered } = element
  return buffered.length > 0 ? buffered.end(buffered.length - 1) : 0
}

/** Native video element of the video mode (static file, no HLS). */
export const createVideoElement = (): HTMLVideoElement => {
  const video = document.createElement('video')
  video.preload = 'auto'
  video.playsInline = true
  video.className = 'bg-surface size-full object-contain'
  return video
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
