/**
 * Pure helpers for the detail-page cast section.
 *
 * @module domains/anime/components/anime-cast/helpers
 */
import type { AnimeCharacter } from '@anime/types'

type VoiceActors = AnimeCharacter['voiceActors']
type Person = NonNullable<VoiceActors>[number]['person']

const JAPANESE_LANGUAGE = 'japanese'

/**
 * Picks the Japanese voice actor of a character.
 *
 * @param voiceActors - Dub cast, `null`/`undefined` when unknown
 * @returns The Japanese voice's person, or `undefined`
 */
export const pickJapaneseVoiceActor = (
  voiceActors: VoiceActors
): Person | undefined =>
  voiceActors?.find(
    ({ language }) => language.toLowerCase() === JAPANESE_LANGUAGE
  )?.person
