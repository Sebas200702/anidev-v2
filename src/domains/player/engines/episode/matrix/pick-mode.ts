/**
 * Mode switching of the language matrix.
 *
 * @module domains/player/engines/episode/matrix/pick-mode
 */
import { languageKey } from '@player/engines/episode/languages'
import type { PlaybackLanguageOption } from '@player/engines/episode/languages'
import { ofKind } from './of-kind'
import type { EpisodeMode } from './types'

/**
 * Option key for switching to `mode`: same language when the mode has it,
 * otherwise the mode's first option.
 *
 * @returns `undefined` when the episode has no option of that mode
 */
export const pickMode = (
  languages: readonly PlaybackLanguageOption[],
  selectedKey: string | null,
  mode: EpisodeMode
): string | undefined => {
  const current = languages.find(
    (option) => languageKey(option) === selectedKey
  )
  const options = ofKind(languages, mode)
  const next =
    options.find((option) => option.language === current?.language) ??
    options[0]
  return next ? languageKey(next) : undefined
}
