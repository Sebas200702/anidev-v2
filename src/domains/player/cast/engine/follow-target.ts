/**
 * Keeps the receiver on the subtitles and the quality the viewer picks.
 *
 * @module domains/player/cast/engine/follow-target
 */
import type { CastController } from '@player/cast/controller'
import type { CastTarget } from '@player/types'

/** Languages the receiver tracks carry; they only travel with a load. */
const languagesOf = (target: CastTarget | undefined) =>
  target?.textTracks?.map((track) => track.language).join('|') ?? ''

/** How the follower loads the media again. */
export interface TargetReload {
  /** New subtitle languages arrived: load at `position` with them. */
  reload(position: number | undefined): void
  /** The stream URL may have changed: load only when it did. */
  resync(): void
}

/**
 * Creates the follower of one engine.
 *
 * @param controller - Cast controller holding the session
 * @param source - The engine's current cast target
 * @param load - How to load the media again
 * @returns `follow(target)` to (re)start watching, `follow(undefined)` to stop
 * @remarks
 * When the episode gained languages since the load (the playback poll adds
 * them late), the media is loaded again at the TV position with the new tracks.
 */
export const createTargetFollower = (
  controller: CastController,
  source: () => CastTarget | undefined,
  { reload, resync }: TargetReload
) => {
  let stops: Array<(() => void) | undefined> = []
  return (target: CastTarget | undefined) => {
    for (const stop of stops) stop?.()
    stops = []
    if (!controller.control) return
    const loaded = languagesOf(target)
    stops = [
      target?.watchTextTrack?.((language) => {
        if (languagesOf(source()) === loaded)
          return controller.control?.setTextTrack(language)
        reload(controller.control?.getSnapshot().position)
      }),
      target?.watchQuality?.(resync),
    ]
  }
}
