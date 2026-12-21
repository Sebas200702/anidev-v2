/**
 * Pure helpers of the voice-role card.
 *
 * @module domains/people/components/role-card/helpers
 */
import type { PersonVoice } from '@people/types'

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

/**
 * Prefix of a role card's top line (`Main`, or `English · Main` when
 * `showLanguage`), kept separate from the anime title so the title span can
 * swap independently with the user's title language preference.
 */
export const getRolePrefix = (
  { anime, language }: PersonVoice,
  showLanguage: boolean
): string => {
  const [first] = anime
  return [showLanguage ? language : '', first ? capitalize(first.role) : '']
    .filter(Boolean)
    .join(' · ')
}

/**
 * Top line of a role card: `Main · Steins;Gate`, preceded by the dub
 * language when `showLanguage`. The role and title are the character's in its
 * best-known anime.
 *
 * @returns The line, or `''` when nothing is known
 */
export const getRoleLine = (
  voice: PersonVoice,
  showLanguage: boolean
): string => {
  const [first] = voice.anime
  return [getRolePrefix(voice, showLanguage), first?.title ?? '']
    .filter(Boolean)
    .join(' · ')
}
