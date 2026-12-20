/**
 * Cast format of a music source.
 *
 * @module domains/player/engines/audio/cast-format
 * @remarks
 * Music URLs are proxy paths (`/media/music/:id/audio`) without extension, so
 * the format falls back to the element kind; an explicit extension wins.
 */
import {
  AUDIO_CAST_FORMATS,
  DEFAULT_AUDIO_CAST_FORMAT,
  DEFAULT_VIDEO_CAST_FORMAT,
  VIDEO_CAST_FORMATS,
} from './constants'

const extensionOf = (url: string): string => {
  const path = url.split(/[?#]/)[0] ?? ''
  const name = path.split('/').pop() ?? ''
  return name.includes('.') ? (name.split('.').pop() ?? '').toLowerCase() : ''
}

/**
 * Format the receiver should be told for a music source.
 *
 * @param url - Source URL of the playing element
 * @param isAudio - `true` for the audio-mode element
 */
export const getMusicCastFormat = (url: string, isAudio: boolean): string => {
  const extension = extensionOf(url)
  if (isAudio) return AUDIO_CAST_FORMATS[extension] ?? DEFAULT_AUDIO_CAST_FORMAT
  return VIDEO_CAST_FORMATS[extension] ?? DEFAULT_VIDEO_CAST_FORMAT
}
