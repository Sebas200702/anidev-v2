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
  /** Server the viewer chose for this anime; its sources go first. */
  titleServer?: string
  /** The episode is open: a speed change now is the viewer's. */
  isTitleOpen?: boolean
  /** Opens the "Ask me" language chooser once the episode is open. */
  askLanguage?: () => void
  /** Playback is still resolving: later polls may bring more languages. */
  isPlaybackPending?: boolean
  /** The viewer picked a language or server by hand for this episode. */
  isLanguageManual?: boolean
  /** The late-language chooser was already offered for this episode. */
  hasOfferedLateLanguage?: boolean
  /** Key of the last late option applied or offered (never retried). */
  lateLanguageKey?: string
  /** Moves to the option `key` keeping the position; not a viewer pick. */
  autoSelectLanguage?: (key: string) => void
  /** Moves to the option `key` as the viewer's own pick. */
  selectLanguage?: (key: string) => void
  /** Crowd scene contributor hook (S29); restarts on each attached source. */
  sceneHook?: SceneHook
  /** Seconds each source lasts; only filled in a room or once opened. */
  durations?: Record<string, number>
  /** Servers that failed in this load, by source id. */
  deadSources?: ReadonlySet<string>
  /** Nothing here has the room's cut, so any source may play. */
  isApart?: boolean
  /** Matches the room's version again (it is known, or it changed). */
  alignToRoom?: () => void
  /** Builds track elements (injected in tests). */
  createTrack?: (tag: 'track') => HTMLTrackElement
  /** Reads subtitle files (injected in tests). */
  fetchImpl?: typeof fetch
}

/** Every playable source of the loaded playback. */
export const allSources = (ctx: EpisodeContext): EpisodePlaybackSource[] =>
  ctx.data ? [...ctx.data.sources.sub, ...ctx.data.sources.dub] : []
