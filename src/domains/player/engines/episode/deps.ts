/**
 * Injection points of the episode engine, replaced by fakes in tests.
 *
 * @module domains/player/engines/episode/deps
 */
import type { SkipSegment } from '@anime/services/skip-times/skip-times-types'
import type { playerStore } from '@player/stores/use-player-store/store'
import type { ContributorDeps } from '@player/scene-contribute'
import type { DriverDeps } from './driver'
import type { pollPlayback } from './playback'
import type { EpisodePlaybackSource } from './types'

/** Optional collaborators of `createEpisodeEngine`. */
export interface EpisodeEngineDeps {
  createVideo?: () => HTMLVideoElement
  createTrack?: (tag: 'track') => HTMLTrackElement
  store?: typeof playerStore
  driver?: DriverDeps
  /** Overrides of the crowd scene contributor's environment (tests). */
  sceneContribute?: ContributorDeps
  fetchImpl?: typeof fetch
  poll?: typeof pollPlayback
  /** Reports a failing source to the server (once per source). */
  report?: (source: EpisodePlaybackSource) => void
  fetchSegments?: (
    malId: number,
    number: number,
    duration: number,
    signal: AbortSignal
  ) => Promise<readonly SkipSegment[]>
}
