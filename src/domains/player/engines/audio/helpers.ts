/**
 * Pure helpers of the audio engine.
 *
 * @module domains/player/engines/audio/helpers
 */
import type { EngineStatus } from '@player/types'

/** Same-origin proxy URL of a track's audio (Range-capable, no CORS). */
export const getAudioSourceUrl = (musicId: number): string =>
  `/media/music/${musicId}/audio`

/** Finite, non-negative seconds (`NaN` while metadata is missing becomes 0). */
export const toSeconds = (value: number): number =>
  Number.isFinite(value) && value > 0 ? value : 0

/** Engine status derived from the element's flags. */
export const getElementStatus = (
  element: Pick<HTMLAudioElement, 'paused' | 'ended' | 'error'>,
  isLoading: boolean
): EngineStatus => {
  if (element.error) return 'error'
  if (isLoading) return 'loading'
  if (element.ended) return 'ended'
  return element.paused ? 'paused' : 'playing'
}

/** Seconds of media buffered ahead of the start (end of the last range). */
export const getBufferedEnd = (element: Pick<HTMLAudioElement, 'buffered'>) => {
  const { buffered } = element
  return buffered.length > 0 ? buffered.end(buffered.length - 1) : 0
}
