/**
 * Binds a manga engine to the cast controller without wrapping it.
 *
 * @module domains/player/cast/engine/manga-binding
 * @remarks
 * The reader reads extra members off the manga engine, so the engine keeps
 * its identity (no {@link withCast} decorator). While a page-driven session
 * runs, every page turn loads the new page image into it. Receiver
 * time/status/ended changes are ignored: an image has no timeline. Like the
 * decorator, cleanup only detaches: the session belongs to the controller and
 * the next manga engine adopts it.
 */
import type { MediaEngine } from '@player/types'
import { castController, type CastController } from '@player/cast/controller'
import { buildReceiverMedia } from '@player/cast/receiver'

/**
 * Makes the page on screen castable and keeps a running session on it.
 *
 * @param engine - The manga engine exposing `castTarget`
 * @param controller - Cast controller (defaults to the page's)
 * @param origin - Origin the receiver loads relative URLs from
 * @returns Cleanup: unbinds the engine, the session keeps running
 */
export const bindMangaCast = (
  engine: MediaEngine,
  controller: CastController = castController,
  origin: () => string = () => window.location.origin
): (() => void) => {
  const source = () => engine.castTarget?.()
  /** Page the TV shows; set once its load succeeded so a failure retries. */
  let shownUrl: string | undefined
  let inFlightUrl: string | undefined
  let isDestroyed = false
  controller.bind(engine.kind, source)

  const follow = () => {
    const target = source()
    if (isDestroyed || !controller.control || !target) return
    if (target.url === shownUrl || target.url === inFlightUrl) return
    const media = buildReceiverMedia(target, origin())
    if (!media) return
    const url = target.url
    inFlightUrl = url
    controller.control
      .load(media)
      .then(() => {
        if (inFlightUrl === url) shownUrl = url
      })
      .catch(() => undefined)
      .finally(() => {
        if (inFlightUrl === url) inFlightUrl = undefined
      })
  }
  const stopEngine = engine.subscribe((event) => {
    if (event.type === 'ready') {
      // Something else may have played since: the TV is not on this page.
      shownUrl = undefined
      controller.refresh()
    }
    if (event.type === 'ready' || event.type === 'timeupdate') follow()
  })
  const stopController = controller.subscribe((event) => {
    if (event.type === 'start') shownUrl = source()?.url
    if (event.type === 'end') {
      shownUrl = undefined
      inFlightUrl = undefined
    }
  })

  return () => {
    isDestroyed = true
    stopController()
    stopEngine()
    controller.unbind(engine.kind, source)
    controller.refresh()
  }
}
