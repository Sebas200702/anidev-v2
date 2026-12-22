/**
 * Episode engine: Video.js-free playback of anime episodes on one `<video>`.
 *
 * @module domains/player/engines/episode/engine
 * @remarks
 * The element is created once and attached once, never re-parented. `load`
 * resolves the episode's sources through the playback endpoint (payloads
 * never hold signed URLs), picks the language, applies real resume (E13),
 * opens a source with silent failover (E5) and applies the quality
 * preference (E1). Episode-only actions reach the engine through
 * `episodeControls`; the UI reads `episodeSessionStore`.
 */
import { sharedAudioChain } from '@player/engines/audio-chain/shared-chain'
import { sourcesExhausted } from '@player/errors'
import { playerStore } from '@player/stores/use-player-store/store'
import type {
  EngineEvent,
  EngineLoadOptions,
  EpisodeItem,
  MediaEngine,
} from '@player/types'
import { createCueWatcher } from './captions'
import { createEpisodePip } from './pip'
import { createPreviewRefresh, watchDataSaver } from './previews'
import { CAPABILITIES } from './capabilities'
import type { EpisodeContext } from './context'
import { createSourceDriver } from './driver'
import { createRecovery } from './recover'
import { createFailover, createFailureReporter } from './failover'
import { askLanguage } from './language-choice'
import { createEpisodeControls } from './episode-controls'
import { candidatesOf } from './selection'
import { loadEpisode } from './load-episode'
import { patchSession, resetSession, setEpisodeControls } from './session'
import { castTargetOf } from './cast-target'
import { createVideoAudio } from './audio-route'
import { createSceneHook } from './scene-hook'
import { createVideoElement, readSnapshot } from './video'
import { bindVideoEvents } from './video-events'
import type { EpisodeEngineDeps } from './deps'

/** Creates the episode engine; nothing is fetched until `load`. */
export const createEpisodeEngine = (
  deps: EpisodeEngineDeps = {}
): MediaEngine<EpisodeItem> => {
  const video = (deps.createVideo ?? createVideoElement)()
  const store = deps.store ?? playerStore
  const sound = createVideoAudio(video, deps.chain ?? sharedAudioChain)
  const listeners = new Set<(event: EngineEvent) => void>()
  const emit = (event: EngineEvent) => {
    for (const listener of listeners) listener(event)
  }
  const report = deps.report ?? createFailureReporter()
  const ctx: EpisodeContext = {
    video,
    driver: createSourceDriver(video, deps.driver),
    failover: undefined as never,
    getPrefs: () => store.getState().prefs,
    controller: new AbortController(),
    heights: [],
    isLoading: false,
    createTrack: deps.createTrack,
  }
  let recover: (() => Promise<void>) | undefined
  ctx.failover = createFailover({
    getCandidates: () => candidatesOf(ctx),
    attach: async (source, startAt) => {
      const result = await ctx.driver.attach(source, {
        startAt,
        signal: ctx.controller.signal,
        onFatal: () => void recover?.(),
        onLevel: (height) => patchSession({ activeHeight: height || null }),
      })
      ctx.heights = result.heights
      ctx.playing = source
      ctx.sceneHook?.onSource()
    },
    report,
    onExhausted: () => sourcesExhausted(ctx.item?.uid ?? 'episode'),
  })
  ctx.sceneHook = createSceneHook(ctx, deps.sceneContribute)
  const cueWatcher = createCueWatcher(video, (cues) => patchSession({ cues }))
  ctx.watchCues = cueWatcher.watch
  ctx.refreshPreview = createPreviewRefresh(ctx, deps.fetchImpl)
  const stopDataSaverWatch = watchDataSaver(() => ctx.refreshPreview?.())
  ctx.pip = (deps.createPip ?? createEpisodePip)(video, () => ctx.surface)
  const controls = createEpisodeControls(ctx, store, emit)
  recover = createRecovery(ctx, emit, controls.afterReopen)
  const unbind = bindVideoEvents(ctx, emit, store)
  setEpisodeControls(controls.public)
  ctx.selectLanguage = controls.public.selectLanguage
  ctx.autoSelectLanguage = controls.autoSelectLanguage
  ctx.askLanguage = () =>
    void askLanguage(ctx, store.getState().prefs.language, (key) =>
      controls.public.selectLanguage(key)
    )

  return {
    kind: 'episode',
    capabilities: CAPABILITIES,
    load: (item: EpisodeItem, options: EngineLoadOptions) =>
      loadEpisode(ctx, emit, deps, item, options),
    async play() {
      await sound.connect()
      if (!ctx.isHeldForChoice) return video.play()
      // Ask-to-resume: stay paused at the saved position until the viewer
      // answers the card; the store then reads paused from the element.
      ctx.isHeldForChoice = false
      setTimeout(() => emit({ type: 'statuschange' }), 0)
    },
    pause: () => video.pause(),
    seek(seconds) {
      video.currentTime = seconds
      controls.switching.noteSeek(seconds)
    },
    setVolume: sound.setVolume,
    setRate: controls.applyRate,
    nudge: (rate) => void Object.assign(video, { playbackRate: rate }),
    getSnapshot: () =>
      controls.switching.hold(readSnapshot(video, ctx.isLoading)),
    castTarget: () => castTargetOf(ctx),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    attach(surface) {
      ctx.surface = surface
      if (ctx.pip?.isOpen()) return
      if (video.parentNode !== surface) surface.append(video)
    },
    destroy() {
      ctx.sceneHook?.stop()
      ctx.recorder?.flush(video.currentTime, video.duration)
      ctx.controller.abort()
      // Close the pop-up and forget the home so its `pagehide` cannot bring
      // the dead element back into the page.
      ctx.pip?.close()
      ctx.surface = undefined
      unbind()
      cueWatcher.dispose()
      stopDataSaverWatch()
      ctx.driver.destroy()
      video.remove()
      setEpisodeControls(undefined)
      resetSession()
      listeners.clear()
    },
  }
}
