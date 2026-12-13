/**
 * What a cast session needs from the playing music video.
 *
 * @module domains/player/engines/audio/cast-target
 */
import type { CastTarget, MusicItem } from '@player/types'

/**
 * The video being played, `undefined` in audio mode or before a load.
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
  if (!item || active === audio || !active.src) return undefined
  return {
    element: active,
    url: active.src,
    format: 'mp4',
    title: item.title,
    subtitle: item.subtitle,
    artworkUrl: item.artworkUrl,
    position: active.currentTime,
  }
}
