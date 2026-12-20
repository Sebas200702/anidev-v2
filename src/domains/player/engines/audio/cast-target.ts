/**
 * What a cast session needs from the playing music: the music video, or
 * the audio track in audio mode.
 *
 * @module domains/player/engines/audio/cast-target
 */
import type { CastTarget, MusicItem } from '@player/types'
import { getMusicCastFormat } from './cast-format'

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
  const url = active.currentSrc || active.src
  if (!item || !url) return undefined
  return {
    element: active,
    url,
    format: getMusicCastFormat(url, active === audio),
    title: item.title,
    subtitle: item.subtitle,
    artworkUrl: item.artworkUrl,
    metadata: {
      kind: 'music',
      title: item.title,
      artist: item.subtitle,
      album: item.payload.animeTitle,
      images: item.artworkUrl ? [item.artworkUrl] : [],
    },
    position: active.currentTime,
  }
}
