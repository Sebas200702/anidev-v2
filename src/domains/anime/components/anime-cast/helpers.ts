/**
 * Pure helpers for the detail-page cast section.
 *
 * @module domains/anime/components/anime-cast/helpers
 */
import type { AnimeCharacter } from '@anime/types'
import { JAPANESE_LANGUAGE_ID } from './constants'
import type { CastLanguage } from './types'

type VoiceActors = AnimeCharacter['voiceActors']
type Person = NonNullable<VoiceActors>[number]['person']

/**
 * Stable id for a dub language, usable in `data-*` attributes.
 *
 * @example toCastLanguageId('Portuguese (BR)') // 'portuguese-br'
 */
export const toCastLanguageId = (language: string): string =>
  language
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/**
 * Picks a character's voice actor in one dub language.
 *
 * @param voiceActors - Dub cast, `null`/`undefined` when unknown
 * @param languageId - A {@link toCastLanguageId} id
 * @returns The voice's person, or `undefined`
 */
export const pickVoiceActor = (
  voiceActors: VoiceActors,
  languageId: string
): Person | undefined =>
  voiceActors?.find(({ language }) => toCastLanguageId(language) === languageId)
    ?.person

/**
 * Picks the Japanese voice actor of a character.
 *
 * @param voiceActors - Dub cast, `null`/`undefined` when unknown
 * @returns The Japanese voice's person, or `undefined`
 */
export const pickJapaneseVoiceActor = (
  voiceActors: VoiceActors
): Person | undefined => pickVoiceActor(voiceActors, JAPANESE_LANGUAGE_ID)

/**
 * Dub languages of a cast, for the language picker.
 *
 * @param characters - The full character list
 * @returns Japanese first (the original), then by characters voiced
 */
export const getCastLanguages = (
  characters: AnimeCharacter[]
): CastLanguage[] => {
  const languages = new Map<string, CastLanguage>()
  for (const { voiceActors } of characters) {
    const seen = new Set<string>()
    for (const { language } of voiceActors ?? []) {
      const id = toCastLanguageId(language)
      if (seen.has(id)) continue
      seen.add(id)
      const entry = languages.get(id) ?? { id, label: language, count: 0 }
      entry.count += 1
      languages.set(id, entry)
    }
  }
  return [...languages.values()].sort(
    (a, b) =>
      Number(b.id === JAPANESE_LANGUAGE_ID) -
        Number(a.id === JAPANESE_LANGUAGE_ID) || b.count - a.count
  )
}
