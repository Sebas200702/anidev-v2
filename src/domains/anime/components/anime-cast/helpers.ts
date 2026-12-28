/**
 * Pure helpers for the detail-page cast section.
 *
 * @module domains/anime/components/anime-cast/helpers
 */
import { buildPersonHref } from '@people/utils/people-href'
import { formatPersonName } from '@utils/person-name'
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

const SAFE_LANGUAGE_ID = /^[a-z0-9-]+$/

/**
 * Generates CSS `:has()` rules that hide non-selected voice blocks inside
 * `[data-cast]` when a radio input with `data-cast-language` is checked.
 *
 * @param languages - Available dub languages
 * @returns Stylesheet text, or empty string when no valid languages exist
 */
export const buildCastLanguageCss = (
  languages: ReadonlyArray<Pick<CastLanguage, 'id'>>
): string => {
  const selectors = languages
    .filter(({ id }) => SAFE_LANGUAGE_ID.test(id))
    .map(
      ({ id }) =>
        `[data-cast]:has([data-cast-language="${id}"]:checked) [data-cast-voice]:not([data-cast-voice="${id}"])`
    )
  return selectors.length > 0 ? `${selectors.join(',\n')}{display:none}` : ''
}

/**
 * One voice per dub language of a cast card or row.
 *
 * @param voiceActors - The character's dubs
 * @param languages - Languages the section offers, in picker order
 * @returns The actor of each language with their name and page, when known,
 * and how many other voice actors the character has (`others`)
 */
export const buildCastVoices = (
  { voiceActors }: Pick<AnimeCharacter, 'voiceActors'>,
  languages: ReadonlyArray<CastLanguage>
) =>
  languages.map((language) => {
    const actor = pickVoiceActor(voiceActors, language.id)
    return {
      ...language,
      actor,
      actorName: actor && formatPersonName(actor.name),
      actorHref: actor && buildPersonHref(actor),
      others: actor ? Math.max((voiceActors?.length ?? 1) - 1, 0) : 0,
    }
  })
