/**
 * What a cast session needs from the playing music: the music video, or
 * the audio track in audio mode.
 *
 * @module domains/player/engines/audio/cast-target
 */
import type { CastTarget, MusicItem } from '@player/types'

/**
 * The element being played (video as `mp4`, audio as `audio`), `undefined`
 * before a load.
 *
 * @param item - Track loaded in the engine
 * @param active - The element playing now
 * @param audio - The engine's `<audio>` element (never cast)
 */
export const musicCastTarget = (
  item: MusicItem | undefined,
  active: HTMLMediaElement,
  audio: HTMLMediaElement
): CastTarget | undefined => {
  if (!item || !active.src) return undefined
  return {
    element: active,
    url: active.src,
    format: active === audio ? 'audio' : 'mp4',
    title: item.title,
    subtitle: item.subtitle,
    artworkUrl: item.artworkUrl,
    position: active.currentTime,
  }
}
