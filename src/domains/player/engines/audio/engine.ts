/**
 * Music engine over an `<audio>` and a native `<video>` element.
 *
 * @module domains/player/engines/audio/engine
 * @remarks
 * Plays `/media/music/{id}/audio` or `/video` (`?version=`, `?resolution=`).
 * Elements are attached once, never re-parented. Output goes through the
 * single `AudioContext` graph, created on the first `play()` (a user
 * gesture). The coordinator crossfades two instances with `fadeTo`; mode,
 * version and resolution changes keep the position (see `transfer.ts`).
 */
import type { EngineLoadOptions, MusicItem } from '@player/types'
import { createMusicChanges } from './changes'
import { musicCastTarget } from './cast-target'
import { MUSIC_CAPABILITIES } from './constants'
import { createMusicElements } from './elements'
import type { ElementFactories } from './elements'
import { createEventHub } from './events'
import { createAudioGraph } from './graph'
import type { ContextFactory } from './graph'
import { getItemUrl, getStorage, readSnapshot } from './helpers'
import { waitForLoad } from './fallback'
import { createLoudnessTracker } from './loudness-tracker'
import {
  isActiveMusicControls,
  setMusicControls,
  writeMusicPrefs,
} from './session'
import type { MusicEngine } from './types'

/** Injection points, replaced by fakes in tests. */
export interface AudioEngineDeps extends ElementFactories {
  createContext?: ContextFactory
  storage?: Pick<Storage, 'getItem' | 'setItem'>
}

/** Creates a music engine; nothing is allocated until `load`/`play`. */
export const createAudioEngine = (deps: AudioEngineDeps = {}): MusicEngine => {
  const hub = createEventHub()
  const elements = createMusicElements(deps, hub)
  const graph = createAudioGraph(deps.createContext)
  const loudness = createLoudnessTracker({
    graph,
    storage: deps.storage ?? getStorage(),
  })
  let volume = 1
  let rate = 1
  let isLoading = false
  let preloader: HTMLAudioElement | undefined
  let item: MusicItem | undefined

  const changes = createMusicChanges({
    graph,
    getItem: () => item,
    getRate: () => rate,
    getActive: elements.getActive,
    getElement: elements.get,
    swap(element) {
      elements.activate(element)
      loudness.attach(element)
    },
    freeze: (isFrozen) => {
      elements.isFrozen = isFrozen
    },
    onChange: () => hub.emit({ type: 'infochange' }),
    onSwitching: (isSwitching) => hub.emit({ type: 'switching', isSwitching }),
  })

  const engine: MusicEngine = {
    kind: 'music',
    capabilities: MUSIC_CAPABILITIES,
    async load(target: MusicItem, { startAt, signal }: EngineLoadOptions) {
      item = target
      isLoading = true
      const { mode } = changes.begin(target)
      const element = elements.get(mode)
      const previous = elements.getActive()
      if (element !== previous) previous.pause()
      elements.activate(element)
      element.src = getItemUrl(target, mode)
      element.playbackRate = rate
      const ready = waitForLoad({
        target,
        element,
        signal,
        elements,
        changes,
        rate,
      })
      element.load()
      setMusicControls(engine)
      loudness.begin(target.payload.musicId, changes.getNormalize())
      try {
        await ready
      } finally {
        isLoading = false
      }
      const active = elements.getActive()
      if (startAt) active.currentTime = startAt
      hub.emit({ type: 'ready' })
    },
    async play() {
      const active = elements.getActive()
      await graph.connect(active)
      graph.setGain(volume)
      await active.play()
      loudness.attach(active)
    },
    pause: () => elements.getActive().pause(),
    seek(seconds) {
      elements.getActive().currentTime = seconds
    },
    setVolume(value) {
      volume = value
      if (graph.isConnected) graph.setGain(value)
      else elements.get('audio').volume = value
    },
    setRate(value) {
      rate = value
      elements.getActive().playbackRate = value
    },
    getSnapshot: () => readSnapshot(elements.getActive(), isLoading),
    subscribe: hub.subscribe,
    async preload(next: MusicItem) {
      preloader ??= (deps.createAudio ?? (() => new Audio()))()
      preloader.preload = 'auto'
      preloader.src = getItemUrl(next)
    },
    fadeTo(target, durationMs) {
      volume = target
      graph.rampTo(target, durationMs / 1000)
    },
    attach: elements.attach,
    castTarget: () =>
      musicCastTarget(item, elements.getActive(), elements.audio),
    setMode: (mode) => changes.change({ mode }),
    setVersion: changes.changeVersion,
    setResolution: (resolution) => changes.change({ resolution }),
    setNormalize(isEnabled) {
      changes.setNormalize(isEnabled)
      writeMusicPrefs({ normalize: isEnabled })
      if (!item) return
      loudness.begin(item.payload.musicId, isEnabled)
      loudness.attach(elements.getActive())
    },
    destroy() {
      elements.release()
      preloader?.removeAttribute('src')
      loudness.stop()
      graph.close()
      hub.clear()
      if (isActiveMusicControls(engine)) setMusicControls(undefined)
    },
  }
  return engine
}
