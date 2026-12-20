/**
 * Keeps the receiver subtitles on the language the viewer picks.
 *
 * @module domains/player/cast/engine/follow-subtitles
 */
import type { CastController } from '@player/cast/controller'
import type { CastTarget } from '@player/types'

/** Languages the receiver tracks carry; they only travel with a load. */
const languagesOf = (target: CastTarget | undefined) =>
  target?.textTracks?.map((track) => track.language).join('|') ?? ''

/**
 * Creates the subtitle follower of one engine.
 *
 * @param controller - Cast controller holding the session
 * @param source - The engine's current cast target
 * @param reload - Loads the media again at `position` (new languages arrived)
 * @returns `follow(target)` to (re)start watching, `follow(undefined)` to stop
 * @remarks
 * When the episode gained languages since the load (the playback poll adds
 * them late), the media is loaded again at the TV position with the new tracks.
 */
export const createSubtitleFollower = (
  controller: CastController,
  source: () => CastTarget | undefined,
  reload: (position: number | undefined) => void
) => {
  let stop: (() => void) | undefined
  return (target: CastTarget | undefined) => {
    stop?.()
    const loaded = languagesOf(target)
    stop = controller.control
      ? target?.watchTextTrack?.((language) => {
          if (languagesOf(source()) === loaded)
            return controller.control?.setTextTrack(language)
          reload(controller.control?.getSnapshot().position)
        })
      : undefined
  }
}
