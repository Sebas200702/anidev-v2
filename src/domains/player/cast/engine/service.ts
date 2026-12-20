/**
 * Engine decorator that makes a video engine castable.
 *
 * @module domains/player/cast/engine/service
 * @remarks
 * While a page-driven session (Google Cast) runs, commands, the snapshot and
 * the events come from the receiver and the local video stays paused. For
 * browser-driven sessions (Remote Playback, AirPlay) the decorator is
 * transparent: the browser mirrors the same `<video>`. When the queue
 * advances during a page-driven session the next media is loaded into the
 * same session; so is the stream a source, language or quality switch lands
 * on (at the TV's position). A level change of the same master keeps the URL,
 * so nothing reloads. When the session ends the local video resumes where the
 * receiver stopped. Destroying the decorator only detaches it: the session
 * belongs to the controller (one per page), so the engine that comes next
 * adopts it. Leaving the player area keeps it too, like a YouTube cast: the TV
 * keeps playing until the viewer stops casting.
 */
import type {
  EngineEvent,
  EngineLoadOptions,
  MediaEngine,
  MediaItem,
} from '@player/types'
import { castController, type CastController } from '@player/cast/controller'
import { buildReceiverMedia } from '@player/cast/receiver'
import { createSubtitleFollower } from './follow-subtitles'
import { CHANGE_EVENTS, mergeRemoteSnapshot } from './remote-state'

/**
 * Wraps `engine` so the cast button works with it.
 *
 * @param engine - An engine exposing `castTarget`
 * @param controller - Cast controller (defaults to the page's)
 * @param origin - Origin the receiver loads relative URLs from
 */
export const withCast = (
  engine: MediaEngine,
  controller: CastController = castController,
  origin: () => string = () => window.location.origin
): MediaEngine => {
  const listeners = new Set<(event: EngineEvent) => void>()
  const emit = (event: EngineEvent) => {
    for (const listener of listeners) listener(event)
  }
  const source = () => engine.castTarget?.()
  controller.bind(engine.kind, source)
  /** URL the receiver plays, to reload only when a switch changed it. */
  let castUrl: string | undefined
  /** A destroyed engine never touches the session another engine adopted. */
  let isDestroyed = false
  const stopEngine = engine.subscribe((event) => {
    if (!controller.control) emit(event)
    else if (event.type === 'switching' && !event.isSwitching) void resync()
  })
  const stopController = controller.subscribe((event) => {
    if (event.type === 'start') {
      castUrl = source()?.url
      followSubtitles(source())
      engine.pause()
      return emit({ type: 'statuschange' })
    }
    if (event.type !== 'end') return emit(CHANGE_EVENTS[event.type])
    followSubtitles(undefined)
    engine.seek(event.position)
    if (event.wasPlaying) engine.play().catch(() => undefined)
    emit({ type: 'statuschange' })
  })

  const followSubtitles = createSubtitleFollower(
    controller,
    source,
    (position) => void handOff(position)
  )
  const handOff = async (startAt?: number) => {
    const target = engine.castTarget?.()
    const media = target && buildReceiverMedia(target, origin())
    if (media)
      await controller.control?.load(
        startAt === undefined ? media : { ...media, startAt }
      )
    if (isDestroyed) return
    castUrl = target?.url
    followSubtitles(target)
    engine.pause()
  }
  /** Loads a switched stream on the same session where the TV is now. */
  const resync = async () => {
    const url = engine.castTarget?.()?.url
    const remote = controller.control?.getSnapshot()
    if (!url || !remote || url === castUrl) return
    await handOff(remote.position)
  }
  const snapshot = () =>
    mergeRemoteSnapshot(engine.getSnapshot(), controller.control?.getSnapshot())

  return {
    kind: engine.kind,
    capabilities: { ...engine.capabilities, cast: true },
    async load(item: MediaItem, options: EngineLoadOptions) {
      await engine.load(item, options)
      controller.refresh()
      if (controller.control) await handOff()
    },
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
    setVolume(volume) {
      controller.control?.setVolume(volume)
      engine.setVolume(volume)
    },
    setRate: (rate) => engine.setRate(rate),
    getSnapshot: snapshot,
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
    destroy() {
      isDestroyed = true
      stopController()
      followSubtitles(undefined)
      // Detach only: the session is the app's, the next engine adopts it.
      controller.unbind(engine.kind, source)
      stopEngine()
      controller.refresh()
      listeners.clear()
      engine.destroy()
    },
  }
}
