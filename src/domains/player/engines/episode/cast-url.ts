/**
 * Stream URL of an episode source with the quality and the audio picked.
 *
 * @module domains/player/engines/episode/cast-url
 */
import type { EpisodePlaybackSource } from './types'

/**
 * The TV cannot choose them itself, and a changed URL is what makes the cast
 * load again.
 *
 * @param height - Vertical resolution; left out, the receiver adapts
 */
export const castStreamUrl = (
  {
    url,
    format,
    audioLanguage,
  }: Pick<EpisodePlaybackSource, 'url' | 'format' | 'audioLanguage'>,
  height?: number
): string => {
  if (format !== 'hls') return url
  const choice = new URLSearchParams()
  if (height !== undefined) choice.set('height', String(height))
  if (audioLanguage) choice.set('audio', audioLanguage)
  return choice.size > 0 ? `${url}?${choice}` : url
}
