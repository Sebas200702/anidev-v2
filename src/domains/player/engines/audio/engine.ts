/**
 * Music engine over an `<audio>` and a native `<video>` element.
 *
 * @module domains/player/engines/audio/engine
 * @remarks Plays `/media/music/{id}/audio` or `/video` through one
 * `AudioContext` graph. The coordinator crossfades two instances with
 * `fadeTo`; a warm one is held (`warm-gate.ts`) until published.
 */
import type { EngineLoadOptions, MusicItem } from '@player/types'
import { musicCastTarget } from './cast-target'
import { MUSIC_CAPABILITIES } from './constants'
import { createEngineChanges } from './engine-changes'
import { createMusicElements } from './elements'
import { createEventHub } from './events'
import { createAudioChain } from '@player/engines/audio-chain/chain'
import { sharedAudioChain } from '@player/engines/audio-chain/shared-chain'
import { createAudioGraph } from './graph'
import { getItemUrl, getStorage, readSnapshot } from './helpers'
import { waitForLoad } from './fallback'
import { createLoudnessTracker } from './loudness-tracker'
import { createPictureFade } from './picture-fade'
import { createPreloader } from './preloader'
import { isActiveMusicControls, setMusicControls } from './session'
import { createWarmGate } from './warm-gate'
import type { AudioEngineDeps } from './engine-deps'
import type { MusicEngine } from './types'

export type { AudioEngineDeps } from './engine-deps'

/** Creates a music engine; nothing is allocated until `load`/`play`. */
export const createAudioEngine = (deps: AudioEngineDeps = {}): MusicEngine => {
  const hub = createEventHub()
  const elements = createMusicElements(deps, hub)
  // A context given by a test is the engine's own; otherwise the page's.
  const chain = deps.createContext
    ? createAudioChain(deps.createContext)
    : sharedAudioChain
  const graph = createAudioGraph(chain)
  const loudness = createLoudnessTracker({
    graph,
    storage: deps.storage ?? getStorage(),
  })
  const picture = createPictureFade(elements)
  const preloader = createPreloader(deps.createAudio)
  let [volume, rate, isLoading] = [1, 1, false]
  let item: MusicItem | undefined
  const life = new AbortController() // aborted by `destroy`

  const changes = createEngineChanges({
    graph,
    elements,
    loudness,
    hub,
    getItem: () => item,
    getRate: () => rate,
  })
  const showControls = () => setMusicControls(engine)
  const warm = createWarmGate(changes, showControls, () => item)
  const engine: MusicEngine = {
    kind: 'music',
    capabilities: MUSIC_CAPABILITIES,
    async load(target: MusicItem, options: EngineLoadOptions) {
      const signal = AbortSignal.any([options.signal, life.signal])
      item = target
      isLoading = true
      hub.cancelRecovery()
      const { mode } = changes.begin(target)
      const element = elements.get(mode)
      const previous = elements.getActive()
      if (element !== previous) previous.pause()
      elements.activate(element)
      picture.sync()
      element.src = getItemUrl(target, mode)
      element.playbackRate = rate
      const ready = waitForLoad({
        target,
        element,
        signal,
        elements,
        changes,
        rate,
        beforeRetry: hub.cancelRecovery,
      })
      element.load()
      if (!warm.isHeld) showControls()
      loudness.begin(target.payload.musicId, changes.getNormalize())
      try {
        await ready
      } finally {
        isLoading = false
      }
      if (options.startAt) elements.getActive().currentTime = options.startAt
      hub.emit({ type: 'ready' })
    },
    hold: warm.hold,
    publish: warm.publish,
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
      picture.onVolume(value)
      if (graph.isConnected) graph.setGain(value)
      else elements.get('audio').volume = value
    },
    setRate(value) {
      rate = value
      elements.getActive().playbackRate = value
    },
    getSnapshot: () => readSnapshot(elements.getActive(), isLoading),
    subscribe: hub.subscribe,
    preload: async (next: MusicItem) => preloader.load(next),
    fadeTo(target, durationMs) {
      volume = target
      graph.rampTo(target, durationMs / 1000)
      picture.fade(target, durationMs)
    },
    attach: elements.attach,
    castTarget: () =>
      musicCastTarget(item, elements.getActive(), elements.audio),
    setMode: (mode) => changes.change({ mode }),
    setVersion: changes.changeVersion,
    setResolution: (resolution) => changes.change({ resolution }),
    setNormalize(isEnabled) {
      changes.setNormalize(isEnabled)
      if (!item) return
      loudness.begin(item.payload.musicId, isEnabled)
      loudness.attach(elements.getActive())
    },
    destroy() {
      life.abort()
      elements.release()
      preloader.release()
      loudness.stop()
      graph.close()
      if (deps.createContext) chain.close()
      hub.clear()
      if (isActiveMusicControls(engine)) setMusicControls(undefined)
    },
  }
  return engine
}
