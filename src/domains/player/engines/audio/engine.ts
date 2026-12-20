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
import { createPlaybackCommands } from './engine-playback'
import { createPreloader } from './preloader'
import { isActiveMusicControls, setMusicControls } from './session'
import { createWarmGate } from './warm-gate'
import type { AudioEngineDeps } from './engine-deps'
import type { MusicEngine } from './types'

export type { AudioEngineDeps } from './engine-deps'
/** Creates a music engine; nothing is allocated until `load`/`play`. */
export const createAudioEngine = (deps: AudioEngineDeps = {}): MusicEngine => {
  const hub = createEventHub((isBuffering) => changes.setBuffering(isBuffering))
  const elements = createMusicElements(deps, hub)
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
  let [volume, rate, isLoading, loads] = [1, 1, false, 0]
  let item: MusicItem | undefined
  const life = new AbortController() // aborted by `destroy`
  const changes = createEngineChanges({
    graph,
    signal: life.signal,
    elements,
    loudness,
    hub,
    getItem: () => item,
    getRate: () => rate,
  })
  const playback = createPlaybackCommands({
    elements,
    graph,
    loudness,
    changes,
    getVolume: () => volume,
  })
  const showControls = () => setMusicControls(engine)
  const warm = createWarmGate(changes, showControls, () => isLoading)
  const engine: MusicEngine = {
    kind: 'music',
    capabilities: MUSIC_CAPABILITIES,
    async load(target: MusicItem, options: EngineLoadOptions) {
      const signal = AbortSignal.any([options.signal, life.signal])
      item = target
      const mine = (loads += 1)
      isLoading = true
      hub.cancelRecovery()
      const { mode } = changes.begin(target)
      const element = elements.get(mode)
      if (element !== elements.getActive()) elements.getActive().pause()
      elements.activate(element)
      changes.setBuffering(true)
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
        if (mine === loads) isLoading = false
        if (mine === loads && !life.signal.aborted) changes.setBuffering(false)
      }
      if (options.startAt) elements.getActive().currentTime = options.startAt
      hub.emit({ type: 'ready' })
    },
    hold: warm.hold,
    publish: warm.publish,
    ...playback,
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
    getSnapshot: () =>
      readSnapshot(elements.getActive(), isLoading || changes.isSwitching()),
    subscribe: hub.subscribe,
    preload: async (next) => preloader.load(next, changes.getMode()),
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
      warm.dispose()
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
