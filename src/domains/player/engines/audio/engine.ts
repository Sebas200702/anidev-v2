/**
 * Music engine over an `<audio>` element (audio mode).
 *
 * @module domains/player/engines/audio/engine
 * @remarks
 * Plays `/media/music/{id}/audio`. The element is created once and attached
 * once; it is never re-parented. Output goes through the single
 * `AudioContext` + `GainNode` graph, created on the first `play()` so it
 * always follows a user gesture. Crossfade stays for a later phase: the
 * coordinator hard-cuts between items and only uses `preload` to warm the
 * HTTP cache of the next track.
 */
import type {
  EngineCapabilities,
  EngineEvent,
  EngineLoadOptions,
  EngineSnapshot,
  MediaEngine,
  MusicItem,
} from '@player/types'
import { type ContextFactory, createAudioGraph } from './graph'
import {
  getAudioSourceUrl,
  getBufferedEnd,
  getElementStatus,
  toSeconds,
} from './helpers'

/** Injection points, replaced by fakes in tests. */
export interface AudioEngineDeps {
  createAudio?: () => HTMLAudioElement
  createContext?: ContextFactory
}

const CAPABILITIES: EngineCapabilities = {
  seek: true,
  rate: true,
  quality: false,
  captions: false,
  audioTracks: false,
  pip: false,
  cast: false,
  crossfade: true,
  temporal: true,
}

const abortError = () => new DOMException('Load aborted', 'AbortError')

/** Creates a music engine; nothing is allocated until `load`/`play`. */
export const createAudioEngine = (
  deps: AudioEngineDeps = {}
): MediaEngine<MusicItem> => {
  const createAudio = deps.createAudio ?? (() => new Audio())
  const audio = createAudio()
  audio.preload = 'auto'
  const graph = createAudioGraph(deps.createContext)
  const listeners = new Set<(event: EngineEvent) => void>()
  let volume = 1
  let isLoading = false
  let preloader: HTMLAudioElement | undefined

  const emit = (event: EngineEvent) => {
    for (const listener of listeners) listener(event)
  }
  audio.addEventListener('timeupdate', () => emit({ type: 'timeupdate' }))
  audio.addEventListener('ended', () => emit({ type: 'ended' }))
  for (const type of ['playing', 'pause'])
    audio.addEventListener(type, () => emit({ type: 'statuschange' }))
  audio.addEventListener('error', () =>
    emit({ type: 'error', message: 'audio-error', fatal: true })
  )

  const waitUntilReady = (signal: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      const done = (callback: () => void) => {
        for (const type of ['canplay', 'error'])
          audio.removeEventListener(type, onEvent)
        signal.removeEventListener('abort', onAbort)
        callback()
      }
      const onEvent = (event: Event) =>
        done(() =>
          event.type === 'error' ? reject(new Error('audio-error')) : resolve()
        )
      const onAbort = () => done(() => reject(abortError()))
      if (signal.aborted) return reject(abortError())
      audio.addEventListener('canplay', onEvent)
      audio.addEventListener('error', onEvent)
      signal.addEventListener('abort', onAbort)
    })

  return {
    kind: 'music',
    capabilities: CAPABILITIES,
    async load(item: MusicItem, { startAt, signal }: EngineLoadOptions) {
      isLoading = true
      audio.src = getAudioSourceUrl(item.payload.musicId)
      const ready = waitUntilReady(signal)
      audio.load()
      try {
        await ready
      } finally {
        isLoading = false
      }
      if (startAt) audio.currentTime = startAt
      emit({ type: 'ready' })
    },
    async play() {
      await graph.connect(audio)
      audio.volume = 1
      graph.setGain(volume)
      await audio.play()
    },
    pause: () => audio.pause(),
    seek(seconds) {
      audio.currentTime = seconds
    },
    setVolume(value) {
      volume = value
      if (graph.isConnected) graph.setGain(value)
      else audio.volume = value
    },
    setRate(rate) {
      audio.playbackRate = rate
    },
    getSnapshot(): EngineSnapshot {
      return {
        position: toSeconds(audio.currentTime),
        duration: toSeconds(audio.duration),
        buffered: getBufferedEnd(audio),
        status: getElementStatus(audio, isLoading),
      }
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    async preload(item: MusicItem) {
      preloader ??= createAudio()
      preloader.preload = 'auto'
      preloader.src = getAudioSourceUrl(item.payload.musicId)
    },
    fadeTo(target, durationMs) {
      volume = target
      graph.rampTo(target, durationMs / 1000)
    },
    attach(surface) {
      audio.hidden = true
      if (audio.parentNode !== surface) surface.append(audio)
    },
    destroy() {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      audio.remove()
      if (preloader) preloader.removeAttribute('src')
      graph.close()
      listeners.clear()
    },
  }
}
