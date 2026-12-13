/**
 * What a cast session needs from the playing episode.
 *
 * @module domains/player/engines/episode/cast-target
 */
import type { CastTarget } from '@player/types'
import type { EpisodeContext } from './context'

/** The media playing now, `undefined` until a source is open. */
export const castTargetOf = (ctx: EpisodeContext): CastTarget | undefined => {
  const { item, playing, video } = ctx
  if (!item || !playing) return undefined
  return {
    element: video,
    url: playing.url,
    format: playing.format,
    title: item.title,
    subtitle: item.subtitle,
    artworkUrl: item.artworkUrl,
    position: video.currentTime,
  }
}
