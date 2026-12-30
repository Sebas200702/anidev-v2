/**
 * "If it is not available: Ask me" and the language chosen only for episodes.
 *
 * @module domains/player/engines/episode/language-choice
 * @remarks
 * Playback starts on the best option at once; when the preferred language
 * does not exist and the viewer said "Ask me", the in-app chooser offers what
 * the episode has (never `window.confirm`).
 */
import { clientText } from '@shared/i18n/translate/client'
import { askChoice } from '@player/services/ask-choice'
import { readSetting } from '@settings/utils/settings-store'
import type { EpisodeContext } from './context'
import {
  hasLanguage,
  languageKey,
  optionLabel,
  type PlaybackLanguageOption,
} from './languages'
import { isOptionOn } from './room-version'

/** The tag episodes use: their own language, or the preferred one. */
export const episodeLanguageTag = (preferred: string): string => {
  const own = readSetting('site.language.episodes')
  return typeof own === 'string' && own !== 'preferred' && own !== ''
    ? own
    : preferred
}

/** The viewer said "Ask me" and nothing is in the preferred language. */
export const needsLanguageChoice = (
  languages: readonly PlaybackLanguageOption[],
  preferred: string,
  fallback: string
): boolean =>
  fallback === 'ask' &&
  languages.length > 1 &&
  !hasLanguage(languages, preferred)

/** Chooser label of an option, e.g. `Dubbed: Español`. */
export const dubLabel = (option: PlaybackLanguageOption): string =>
  `${option.kind === 'dub' ? clientText('Dubbed') : clientText('Subtitled')}: ${optionLabel(option)}`

/** Asks which language to use; a dismissed question keeps the start option. */
export const askLanguage = async (
  ctx: Pick<
    EpisodeContext,
    'data' | 'option' | 'item' | 'durations' | 'isApart'
  >,
  prefs: { preferred: string; fallback: string },
  select: (key: string) => void
): Promise<void> => {
  const languages = ctx.data?.languages ?? []
  const wanted = episodeLanguageTag(prefs.preferred)
  if (!needsLanguageChoice(languages, wanted, prefs.fallback)) return
  const offered = languages.filter((option) => isOptionOn(ctx, option))
  if (offered.length < 2) return
  const current = ctx.option ? languageKey(ctx.option) : undefined
  const answer = await askChoice({
    title: clientText('Your language is not available'),
    description: clientText('Pick the one to watch this episode in.'),
    choices: offered.map((option) => ({
      id: languageKey(option),
      label: dubLabel(option),
      isPrimary: languageKey(option) === current,
    })),
  })
  if (answer !== null && answer !== current) select(answer)
}
