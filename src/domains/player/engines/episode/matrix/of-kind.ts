/**
 * Options of one mode.
 *
 * @module domains/player/engines/episode/matrix/of-kind
 */
import type { PlaybackLanguageOption } from '@player/engines/episode/languages'
import type { EpisodeMode } from './types'

/** The server options that belong to `kind`. */
export const ofKind = (
  languages: readonly PlaybackLanguageOption[],
  kind: EpisodeMode
): PlaybackLanguageOption[] =>
  languages.filter((option) => option.kind === kind)
