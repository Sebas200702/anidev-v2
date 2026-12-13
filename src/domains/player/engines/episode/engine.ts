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
import { sourcesExhausted } from '@player/errors'
import { playerStore } from '@player/stores/use-player-store/store'
import type {
  EngineEvent,
  EngineLoadOptions,
  EpisodeItem,
  MediaEngine,
} from '@player/types'
import { loadChapters } from './after-load'
import { createCueWatcher } from './captions'
import { createEpisodePip } from './pip'
import { createPreviewRefresh } from './previews'
import { CAPABILITIES } from './capabilities'
import { fetchSkipSegments } from './chapters'
import type { EpisodeContext } from './context'
import { createSourceDriver } from './driver'
import { createFailover, createFailureReporter } from './failover'
import { createEpisodeControls } from './episode-controls'
import { openPlayback } from './open-playback'
import { candidatesOf } from './selection'
import { patchSession, resetSession, setEpisodeControls } from './session'
import { castTargetOf } from './cast-target'
import { createVideoElement, readSnapshot } from './video'
import { bindVideoEvents } from './video-events'
import type { EpisodeEngineDeps } from './deps'

/** Creates the episode engine; nothing is fetched until `load`. */
export const createEpisodeEngine = (
  deps: EpisodeEngineDeps = {}
): MediaEngine<EpisodeItem> => {
  const video = (deps.createVideo ?? createVideoElement)()
  const store = deps.store ?? playerStore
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
  const recover = async () => {
    try {
      await ctx.failover.recover(video.currentTime)
      await controls.afterReopen(!video.paused)
    } catch {
      if (!ctx.controller.signal.aborted)
        emit({ type: 'error', message: 'sources-exhausted', fatal: true })
    }
  }
  ctx.failover = createFailover({
    getCandidates: () => candidatesOf(ctx),
    attach: async (source, startAt) => {
      const result = await ctx.driver.attach(source, {
        startAt,
        signal: ctx.controller.signal,
        onFatal: () => void recover(),
        onLevel: (height) => patchSession({ activeHeight: height || null }),
      })
      ctx.heights = result.heights
      ctx.playing = source
    },
    report,
    onExhausted: () => sourcesExhausted(ctx.item?.uid ?? 'episode'),
  })
  const cueWatcher = createCueWatcher(video, (cues) => patchSession({ cues }))
  ctx.watchCues = cueWatcher.watch
  ctx.refreshPreview = createPreviewRefresh(ctx, deps.fetchImpl)
  ctx.pip = createEpisodePip(video, () => ctx.surface)
  const controls = createEpisodeControls(ctx, store)
  const unbind = bindVideoEvents(ctx, emit, store)
  setEpisodeControls(controls.public)

  return {
    kind: 'episode',
    capabilities: CAPABILITIES,
    async load(item: EpisodeItem, { startAt, signal }: EngineLoadOptions) {
      ctx.recorder?.flush(video.currentTime, video.duration)
      ctx.controller.abort()
      ctx.controller = new AbortController()
      signal.addEventListener('abort', () => ctx.controller.abort(), {
        once: true,
      })
      resetSession()
      ctx.item = item
      ctx.option = undefined
      ctx.playing = undefined
      ctx.isLoading = true
      try {
        await openPlayback(ctx, item, startAt ?? 0, deps)
      } finally {
        ctx.isLoading = false
      }
      emit({ type: 'ready' })
      void loadChapters(
        ctx,
        video.duration,
        deps.fetchSegments ?? fetchSkipSegments
      )
    },
    play() {
      if (!ctx.isHeldForChoice) return video.play()
      // Ask-to-resume: stay paused at the saved position until the viewer
      // answers the card; the store then reads paused from the element.
      ctx.isHeldForChoice = false
      setTimeout(() => emit({ type: 'statuschange' }), 0)
      return Promise.resolve()
    },
    pause: () => video.pause(),
    seek(seconds) {
      video.currentTime = seconds
    },
    setVolume(volume) {
      video.volume = volume
    },
    setRate: controls.public.setRate,
    getSnapshot: () => readSnapshot(video, ctx.isLoading),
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
      ctx.recorder?.flush(video.currentTime, video.duration)
      ctx.controller.abort()
      unbind()
      cueWatcher.dispose()
      ctx.driver.destroy()
      video.remove()
      setEpisodeControls(undefined)
      resetSession()
      listeners.clear()
    },
  }
}
