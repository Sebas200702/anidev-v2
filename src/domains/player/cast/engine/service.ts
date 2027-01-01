/**
 * Engine decorator that makes a video engine castable.
 *
 * @module domains/player/cast/engine/service
 * @remarks
 * While a page-driven session (Google Cast) runs, commands, the snapshot and
 * the events come from the receiver and the local video stays paused; for
 * browser-driven ones (Remote Playback, AirPlay) the decorator is transparent.
 * The next media, a source, language or quality switch (at the TV's position)
 * and the viewer's speed and subtitle style follow into the same session.
 * When it ends the local video resumes where the receiver stopped. Destroying
 * the decorator only detaches: the session belongs to the controller, so the
 * next engine adopts it and the TV keeps playing until the viewer stops it.
 */
import type {
  EngineEvent,
  EngineLoadOptions,
  MediaEngine,
  MediaItem,
} from '@player/types'
import { castController, type CastController } from '@player/cast/controller'
import { buildReceiverMedia } from '@player/cast/receiver'
import { createEngineSlot } from './slot'
import { createTargetFollower } from './follow-target'
import { routeCommands } from './commands'
import { CHANGE_EVENTS } from './remote-state'
import * as castSettings from './settings'

/**
 * Wraps `engine` so the cast button works with it.
 *
 * @param engine - An engine exposing `castTarget`
 * @param controller - Cast controller (defaults to the page's)
 * @param origin - Origin the receiver loads relative URLs from
 * @param settings - Where the viewer's speed and subtitle style come from
 */
export const withCast = (
  engine: MediaEngine,
  controller: CastController = castController,
  origin: () => string = () => window.location.origin,
  settings: castSettings.CastSettings = castSettings.playerCastSettings
): MediaEngine => {
  const listeners = new Set<(event: EngineEvent) => void>()
  const emit = (event: EngineEvent) => {
    for (const listener of listeners) listener(event)
  }
  const source = () => engine.castTarget?.()
  const stopSettings = castSettings.followSettings(controller, settings)
  const slot = createEngineSlot(engine, controller, source)
  const { owns } = slot
  /** URL the receiver plays, to reload only when a switch changed it. */
  let castUrl: string | undefined
  /** A destroyed engine never touches the session another engine adopted. */
  let isDestroyed = false
  /** While an item loads, the hand-off after it already carries the choices. */
  let isLoading = false
  const stopEngine = engine.subscribe((event) => {
    if (!controller.control) emit(event)
    else if (event.type === 'switching' && !event.isSwitching && owns())
      void resync()
  })
  const stopController = controller.subscribe((event) => {
    if (!owns()) return
    if (event.type === 'start') {
      castUrl = source()?.url
      followTarget(source())
      engine.pause()
      return emit({ type: 'statuschange' })
    }
    if (event.type !== 'end') return emit(CHANGE_EVENTS[event.type])
    followTarget(undefined)
    engine.seek(event.position)
    if (event.wasPlaying) resumeLocal()
    emit({ type: 'statuschange' })
  })

  /** Plays on from the TV's position; a refused autoplay stays paused. */
  const resumeLocal = () => {
    // The executor runs synchronously, so play() still happens inside the
    // click; a sync throw or a rejection both settle as a swallowed rejection.
    new Promise((resolve) => resolve(engine.play())).catch(() => undefined)
  }
  const followTarget = createTargetFollower(controller, source, {
    reload: (position) => void handOff(position),
    resync: () => void resync(),
  })
  const handOff = async (startAt?: number) => {
    const target = engine.castTarget?.()
    const built = target && buildReceiverMedia(target, origin())
    const media = built && castSettings.withSettings(built, settings)
    if (media)
      await controller.control?.load(
        startAt === undefined ? media : { ...media, startAt }
      )
    if (isDestroyed) return
    castUrl = target?.url
    followTarget(target)
    engine.pause()
  }
  /** Loads a switched stream on the same session where the TV is now. */
  const resync = async () => {
    const url = engine.castTarget?.()?.url
    const remote = controller.control?.getSnapshot()
    if (isLoading || !url || !remote || url === castUrl) return
    await handOff(remote.position)
  }
  return {
    kind: engine.kind,
    capabilities: { ...engine.capabilities, cast: true },
    async load(item: MediaItem, options: EngineLoadOptions) {
      if (!slot.isHeld) slot.claim()
      isLoading = true
      await engine.load(item, options).finally(() => {
        isLoading = false
      })
      if (isDestroyed) return
      controller.refresh()
      if (controller.control && !slot.isHeld) await handOff()
    },
    ...routeCommands(engine, controller),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    setCaptions: engine.setCaptions && ((code) => engine.setCaptions?.(code)),
    preload:
      engine.preload && ((item) => engine.preload?.(item) ?? Promise.resolve()),
    castTarget: source,
    fadeTo: engine.fadeTo && ((target, ms) => engine.fadeTo?.(target, ms)),
    attach: (surface) => engine.attach(surface),
    ...slot.warmMembers(() => {
      if (isDestroyed) return
      controller.refresh()
      if (controller.control) void handOff()
    }),
    destroy() {
      isDestroyed = true
      stopController()
      stopSettings()
      followTarget(undefined)
      // Detach only: the session is the app's, the next engine adopts it.
      controller.unbind(engine.kind, source)
      stopEngine()
      controller.refresh()
      listeners.clear()
      engine.destroy()
    },
  }
}
