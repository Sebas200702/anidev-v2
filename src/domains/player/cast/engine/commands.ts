/**
 * Transport commands of the decorator: the receiver while a session runs.
 *
 * @module domains/player/cast/engine/commands
 */
import type { CastController } from '@player/cast/controller'
import type { MediaEngine } from '@player/types'
import { mergeRemoteSnapshot } from './remote-state'

/** Routes play/pause/seek/rate to the session, else to `engine`. */
export const routeCommands = (
  engine: MediaEngine,
  controller: CastController
): Pick<
  MediaEngine,
  'play' | 'pause' | 'seek' | 'setVolume' | 'setRate' | 'nudge' | 'getSnapshot'
> => ({
  async play() {
    if (controller.control) return controller.control.play()
    return engine.play()
  },
  pause() {
    if (controller.control) return controller.control.pause()
    engine.pause()
  },
  seek(seconds) {
    if (controller.control) return controller.control.seek(seconds)
    engine.seek(seconds)
  },
  // The TV keeps its own volume: only the viewer's changes reach it, through
  // `followSettings`.
  setVolume(volume) {
    engine.setVolume(volume)
  },
  setRate(rate) {
    controller.control?.setRate(rate)
    engine.setRate(rate)
  },
  // A TV is not corrected by tenths: only this device's own video is.
  nudge(rate) {
    if (!controller.control) engine.nudge?.(rate)
  },
  getSnapshot: () =>
    mergeRemoteSnapshot(
      engine.getSnapshot(),
      controller.control?.getSnapshot()
    ),
})
