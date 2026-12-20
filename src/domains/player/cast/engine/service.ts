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
 * same session; when the session ends the local video resumes where the
 * receiver stopped.
 */
import type {
  CastTarget,
  EngineEvent,
  EngineLoadOptions,
  EngineSnapshot,
  MediaEngine,
  MediaItem,
} from '@player/types'
import { castController, type CastController } from '@player/cast/controller'
import { buildReceiverMedia } from '@player/cast/receiver'

const CHANGE_EVENTS: Record<'time' | 'status' | 'ended', EngineEvent> = {
  time: { type: 'timeupdate' },
  status: { type: 'statuschange' },
  ended: { type: 'ended' },
}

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
  const stopEngine = engine.subscribe((event) => {
    if (!controller.control) emit(event)
  })
  const stopController = controller.subscribe((event) => {
    if (event.type === 'start') return followSubtitles(source())
    if (event.type !== 'end') return emit(CHANGE_EVENTS[event.type])
    followSubtitles(undefined)
    engine.seek(event.position)
    if (event.wasPlaying) engine.play().catch(() => undefined)
    emit({ type: 'statuschange' })
  })

  let stopTextWatch: (() => void) | undefined
  /** Languages the receiver tracks carry; they only travel with a load. */
  const languagesOf = (target: CastTarget | undefined) =>
    target?.textTracks?.map((track) => track.language).join('|') ?? ''
  /**
   * Keeps the receiver subtitles on the language the viewer picks. When the
   * episode gained languages since the load (the playback poll adds them
   * late), the media is loaded again at the TV position with the new tracks.
   */
  const followSubtitles = (target: CastTarget | undefined) => {
    stopTextWatch?.()
    const loaded = languagesOf(target)
    stopTextWatch = controller.control
      ? target?.watchTextTrack?.((language) => {
          if (languagesOf(source()) === loaded)
            return controller.control?.setTextTrack(language)
          const position = controller.control?.getSnapshot().position
          void handOff(position)
        })
      : undefined
  }
  const handOff = async (startAt?: number) => {
    const target = engine.castTarget?.()
    const media = target && buildReceiverMedia(target, origin())
    if (media)
      await controller.control?.load(
        startAt === undefined ? media : { ...media, startAt }
      )
    followSubtitles(target)
    engine.pause()
  }
  const snapshot = (): EngineSnapshot => {
    const base = engine.getSnapshot()
    const remote = controller.control?.getSnapshot()
    if (!remote) return base
    return {
      ...base,
      position: remote.position,
      duration: remote.duration || base.duration,
      status: remote.isPlaying ? 'playing' : 'paused',
    }
  }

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
      stopController()
      followSubtitles(undefined)
      if (controller.unbind(engine.kind, source)) controller.stop()
      stopEngine()
      controller.refresh()
      listeners.clear()
      engine.destroy()
    },
  }
}
