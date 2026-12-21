/**
 * Connects the episode engine to the crowd scene contributor (S29).
 *
 * @module domains/player/engines/episode/scene-hook
 * @remarks
 * `onSource` runs each time a source attaches (first open, failover, quality
 * or language switch): the contributor restarts for that source. `stop` runs
 * on a new episode and on destroy. All failures stay here.
 */
import { castController } from '@player/cast/controller'
import { isCasting } from '@player/cast/availability'
import {
  createSceneContributor,
  type ContributorDeps,
  type SceneContributor,
} from '@player/scene-contribute'
import type { EpisodeContext } from './context'

/** Default cast wiring of the contributor. */
const castDeps = (): ContributorDeps => ({
  isCasting: () => isCasting(castController.store.getState()),
  onCastStart: (cb) =>
    castController.store.subscribe((state, previous) => {
      if (isCasting(state) && !isCasting(previous)) cb()
    }),
})

/** Hook handle of one engine. */
export interface SceneHook {
  onSource: () => void
  stop: () => void
}

/** Creates the hook; `overrides` replace the environment readers in tests. */
export const createSceneHook = (
  ctx: EpisodeContext,
  overrides?: ContributorDeps
): SceneHook => {
  let contributor: SceneContributor | undefined
  let cancelWait: (() => void) | undefined
  const stop = () => {
    cancelWait?.()
    cancelWait = undefined
    contributor?.stop()
  }
  return {
    stop,
    onSource() {
      try {
        stop()
        const { item, playing, video } = ctx
        if (!item || !playing) return
        contributor ??= createSceneContributor(video, {
          ...castDeps(),
          ...overrides,
        })
        const go = (seconds: number) =>
          contributor?.start({
            animeId: item.payload.malId,
            episode: item.payload.number,
            sourceId: playing.id,
            url: playing.url,
            format: playing.format,
            durationMs: seconds * 1000,
          })
        const known = Number.isFinite(video.duration) && video.duration > 0
        const seconds = known ? video.duration : item.durationSeconds
        if (seconds && seconds > 0) return go(seconds)
        const onDuration = () => {
          cancelWait?.()
          cancelWait = undefined
          if (Number.isFinite(video.duration) && video.duration > 0)
            go(video.duration)
        }
        video.addEventListener('durationchange', onDuration, { once: true })
        cancelWait = () =>
          video.removeEventListener('durationchange', onDuration)
      } catch {
        // Never reaches playback.
      }
    },
  }
}
