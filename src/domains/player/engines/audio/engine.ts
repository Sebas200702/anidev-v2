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
import { createEngineParts } from './engine-parts'
import { getItemUrl, readSnapshot } from './helpers'
import { createPreloader } from './preloader'
import {
  isActiveMusicControls,
  setMusicControls,
  writeMusicPrefs,
} from './session'
import { createWarmGate } from './warm-gate'
import type { AudioEngineDeps } from './engine-deps'
import type { MusicEngine } from './types'
import { nudgeElementRate, setElementRate } from './rate'

export type { AudioEngineDeps } from './engine-deps'
/** Creates a music engine; nothing is allocated until `load`/`play`. */
export const createAudioEngine = (deps: AudioEngineDeps = {}): MusicEngine => {
  const life = new AbortController() // aborted by `destroy`
  let [volume, rate, isLoading, loads] = [1, 1, false, 0]
  let item: MusicItem | undefined
  const {
    hub,
    elements,
    chain,
    graph,
    loudness,
    changes,
    playback,
    fallback,
    handover,
    picture,
  } = createEngineParts(deps, {
    signal: life.signal,
    getItem: () => item,
    getRate: () => rate,
    getVolume: () => volume,
    isLoading: () => isLoading,
  })
  const preloader = createPreloader(deps.createAudio)
  const showControls = () => setMusicControls(engine)
  const warm = createWarmGate(changes, showControls, () => isLoading)
  const engine: MusicEngine = {
    kind: 'music',
    capabilities: MUSIC_CAPABILITIES,
    async load(target: MusicItem, options: EngineLoadOptions) {
      const signal = AbortSignal.any([options.signal, life.signal])
      item = target
      loads += 1
      const mine = loads
      isLoading = true
      hub.cancelRecovery()
      fallback.cancel()
      const { mode } = changes.begin(target)
      const element = elements.get(mode)
      if (element !== elements.getActive()) elements.getActive().pause()
      elements.activate(element)
      changes.setBuffering(true)
      picture.sync()
      element.src = getItemUrl(target, mode)
      setElementRate(element, rate)
      const ready = handover.wait({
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
      setElementRate(elements.getActive(), value)
    },
    nudge: (value) => nudgeElementRate(elements.getActive(), value),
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
    setMode(mode) {
      // A fallback still reads Video as the selection: let it end first, the
      // last click then decides. The choice is stored at the click.
      if (fallback.isRunning()) {
        writeMusicPrefs({ mode })
        return fallback.whenDone().then(() => changes.change({ mode }))
      }
      const result = changes.change({ mode })
      if (isLoading) handover.take(result)
      return result
    },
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
