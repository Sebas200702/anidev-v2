/**
 * Shapes of the language matrix the SUB · ES menu renders.
 *
 * @module domains/player/engines/episode/matrix/types
 */
import type { PlaybackLanguageOption } from '@player/engines/episode/languages'

/** Playback mode: original audio with soft or burned-in subtitles, or a dub. */
export type EpisodeMode = PlaybackLanguageOption['kind']

/** One entry of a matrix axis. */
export interface MatrixEntry {
  /** Stable id for React keys. */
  id: string
  label: string
  isChecked: boolean
  isEnabled: boolean
  /** Plain-language reason shown when the entry is disabled. */
  reason?: string
  /** Language option this entry selects, when it selects one. */
  key?: string
  /** The entry turns the soft subtitle track off. */
  isOff?: boolean
}

/** One tab of the mode selector. */
interface ModeEntry {
  mode: EpisodeMode
  isChecked: boolean
  isEnabled: boolean
  reason?: string
}

/** Everything the menu draws for the current selection. */
export interface LanguageMatrix {
  modes: ModeEntry[]
  /** First disabled mode's reason, shown under the tabs. */
  note?: string
  audios: MatrixEntry[]
  subtitles: MatrixEntry[]
}

/** Inputs of {@link buildLanguageMatrix}. */
export interface MatrixInput {
  languages: readonly PlaybackLanguageOption[]
  selectedKey: string | null
  /** Languages that only come in another cut than the room's. */
  offKeys?: readonly string[]
  /** The viewer turned the soft subtitle track off. */
  isSubtitleOff: boolean
  /** Label of the original audio, e.g. `Japonés`. */
  originalLabel: string
}
