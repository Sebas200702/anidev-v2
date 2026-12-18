/**
 * Music engine over an `<audio>` and a native `<video>` element.
 *
 * @module domains/player/engines/audio/engine
 * @remarks Plays `/media/music/{id}/audio` or `/video`. Elements attach once;
 * output goes through one `AudioContext` graph made on the first `play()`. The
 * coordinator crossfades two instances with `fadeTo` (sound and picture, see
 * `picture-fade.ts`); mode/version/resolution changes keep the position.
 */
import type { EngineLoadOptions, MusicItem } from '@player/types'
import { musicCastTarget } from './cast-target'
import { MUSIC_CAPABILITIES } from './constants'
import { createEngineChanges } from './engine-changes'
import { createMusicElements, type ElementFactories } from './elements'
import { createEventHub } from './events'
import { createAudioChain } from '@player/engines/audio-chain/chain'
import { sharedAudioChain } from '@player/engines/audio-chain/shared-chain'
import type { ContextFactory } from '@player/engines/audio-chain/types'
import { createAudioGraph } from './graph'
import { getItemUrl, getStorage, readSnapshot } from './helpers'
import { waitForLoad } from './fallback'
import { createLoudnessTracker } from './loudness-tracker'
import { createPictureFade } from './picture-fade'
import { createPreloader } from './preloader'
import { isActiveMusicControls, setMusicControls } from './session'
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
  let volume = 1
  let rate = 1
  let isLoading = false
  let item: MusicItem | undefined

  const changes = createEngineChanges({
    graph,
    elements,
    loudness,
    hub,
    getItem: () => item,
    getRate: () => rate,
  })

  const engine: MusicEngine = {
    kind: 'music',
    capabilities: MUSIC_CAPABILITIES,
    async load(target: MusicItem, { startAt, signal }: EngineLoadOptions) {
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
    async preload(next: MusicItem) {
      preloader.load(next)
    },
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
