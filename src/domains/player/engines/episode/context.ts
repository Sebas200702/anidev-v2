/**
 * Mutable state shared by the episode engine's modules.
 *
 * @module domains/player/engines/episode/context
 */
import type { EpisodeItem, PlayerPrefs } from '@player/types'
import type { SourceDriver } from './driver'
import type { DocumentPip } from './pip'
import type { Failover } from './failover'
import type { SceneHook } from './scene-hook'
import type { ProgressRecorder } from './progress'
import type {
  EpisodePlaybackSource,
  PlaybackData,
  PlaybackLanguageOption,
} from './types'

/** Everything one loaded episode needs, read and written by the engine. */
export interface EpisodeContext {
  video: HTMLVideoElement
  driver: SourceDriver
  failover: Failover
  getPrefs: () => PlayerPrefs
  item?: EpisodeItem
  data?: PlaybackData
  option?: PlaybackLanguageOption
  recorder?: ProgressRecorder
  /** Aborts everything of the current item. */
  controller: AbortController
  /** Level heights of the loaded manifest. */
  heights: number[]
  /** Source playing now. */
  playing?: EpisodePlaybackSource
  isLoading: boolean
  /** The next `play()` waits for the ask-to-resume card (`resume: 'ask'`). */
  isHeldForChoice?: boolean
  /** The surface the video is attached to (where it returns from a pop-up). */
  surface?: HTMLElement
  /** Document Picture-in-Picture, when the browser has it. */
  pip?: DocumentPip
  /** Rebinds the cue watcher after the subtitle tracks changed. */
  watchCues?: () => void
  /** Reloads the preview source after a source (re)opened. */
  refreshPreview?: () => void
  /** The viewer turned the soft subtitle track off (remembered per anime). */
  isSubtitleOff?: boolean
  /** Crowd scene contributor hook (S29); restarts on each attached source. */
  sceneHook?: SceneHook
  /** Builds track elements (injected in tests). */
  createTrack?: (tag: 'track') => HTMLTrackElement
}

/** Every playable source of the loaded playback. */
export const allSources = (ctx: EpisodeContext): EpisodePlaybackSource[] =>
  ctx.data ? [...ctx.data.sources.sub, ...ctx.data.sources.dub] : []
