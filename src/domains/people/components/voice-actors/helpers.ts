/**
 * Pure helpers of the character's voice-actor section.
 *
 * @module domains/people/components/voice-actors/helpers
 */
import { JAPANESE_LANGUAGE_ID } from '@anime/components/anime-cast/constants'
import { toCastLanguageId } from '@anime/components/anime-cast/helpers'
import type { CastLanguage } from '@anime/components/anime-cast/types'
import type { CharacterProfile } from '@people/types'

type Group = CharacterProfile['voiceActors'][number]

/**
 * Dub languages of a character for the language picker, with the id the
 * shared cast script (`data-cast-language` / `data-cast-voice`) matches on.
 *
 * @param groups - Voice actors grouped by language
 * @returns Japanese (the original) first, then by actors voicing it
 */
export const getVoiceLanguages = (groups: Group[]): CastLanguage[] =>
  groups
    .map(({ language, actors }) => ({
      id: toCastLanguageId(language),
      label: language,
      count: actors.length,
    }))
    .toSorted(
      (a, b) =>
        Number(b.id === JAPANESE_LANGUAGE_ID) -
          Number(a.id === JAPANESE_LANGUAGE_ID) || b.count - a.count
    )

/** Looks up the actors of one language by its picker id. */
export const getActorsOf = (groups: Group[], languageId: string) =>
  groups.find(({ language }) => toCastLanguageId(language) === languageId)
    ?.actors ?? []
