/**
 * Episode session state shared by the engine and the docked surfaces.
 *
 * @module domains/player/engines/episode/session/store
 * @remarks
 * Holds what only an episode has (languages, servers, quality options,
 * chapters, resume prompt). The engine writes it; the docked bar and the
 * over-video tickets read it. Position, status and volume stay in the player
 * store.
 */
import { clientText } from '@shared/i18n/translate/client'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import type { CueLike } from '@player/utils/subtitle-cues'
import type { ChapterCue } from '@player/engines/episode/chapters'
import type { PreviewSource } from '@player/engines/episode/previews'
import type { QualityOption } from '@player/engines/episode/quality'
import type { ResumePrompt } from '@player/engines/episode/resume'
import type {
  EpisodeSubtitle,
  PlaybackLanguageOption,
} from '@player/engines/episode/types'

/** One manual server entry (only shown under "Avanzado"). */
export interface ServerEntry {
  id: string
  name: string
  /** Its subtitles are burned into the video (hardsub). */
  isBuiltIn?: boolean
  /** It is another cut than the one the room watches. */
  isOff?: boolean
}

/** The version of the episode this device plays. */
export interface EpisodeCut {
  /** Queue entry it belongs to. */
  uid: string
  /** Language option, e.g. `sub:en`. */
  key: string
  seconds: number
  /** Nothing here has the cut the room watches. */
  isApart: boolean
}

/** State of the episode being played. */
export interface EpisodeSession {
  languages: PlaybackLanguageOption[]
  /** Languages that only come in another cut than the room's. */
  offKeys: string[]
  cut: EpisodeCut | null
  selectedKey: string | null
  servers: ServerEntry[]
  activeServerId: string | null
  qualityOptions: QualityOption[]
  /** Height of the level or source playing now. */
  activeHeight: number | null
  /** What the viewer asked for: ABR or a height. */
  quality: 'auto' | number
  subtitles: EpisodeSubtitle[]
  subtitleLanguage: string | null
  /** The viewer turned the soft subtitle track off. */
  isSubtitleOff: boolean
  /** Label of the original audio, e.g. `Japonés`. */
  originalLabel: string
  chapters: ChapterCue[]
  /** Where timeline previews come from for the playing source. */
  preview: PreviewSource
  /** Subtitle cues active now, drawn by the DOM overlay. */
  cues: CueLike[]
  resume: { prompt: ResumePrompt; savedAt: number }
  isBuffering: boolean
  /** A source change is loading (the poster and spinner cover the frame). */
  isSwitching: boolean
  /** The episode was refused because it has not aired yet. */
  isNotAired: boolean
  /** Why the last source change was reverted, shown on the bar. */
  notice?: string
}

/** Empty session, used before the first load and between episodes. */
const createEmptySession = (): EpisodeSession => ({
  languages: [],
  offKeys: [],
  cut: null,
  selectedKey: null,
  servers: [],
  activeServerId: null,
  qualityOptions: [],
  activeHeight: null,
  quality: 'auto',
  subtitles: [],
  subtitleLanguage: null,
  isSubtitleOff: false,
  originalLabel: clientText('Japanese'),
  chapters: [],
  preview: { kind: 'none' },
  cues: [],
  resume: { prompt: 'none', savedAt: 0 },
  isBuffering: false,
  isSwitching: false,
  isNotAired: false,
  notice: undefined,
})

/** Singleton session store. */
export const episodeSessionStore = createStore<EpisodeSession>()(() =>
  createEmptySession()
)

/** Merges a change into the session. */
export const patchSession = (change: Partial<EpisodeSession>): void =>
  episodeSessionStore.setState(change)

/** Resets the session (new episode). */
export const resetSession = (): void =>
  episodeSessionStore.setState(createEmptySession(), true)

/** Subscribes a component to a slice of the episode session. */
export const useEpisodeSession = <T>(
  selector: (state: EpisodeSession) => T
): T => useStore(episodeSessionStore, selector)
