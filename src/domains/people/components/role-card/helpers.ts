/**
 * Pure helpers of the voice-role card.
 *
 * @module domains/people/components/role-card/helpers
 */
import type { PersonVoice } from '@people/types'

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

/**
 * Top line of a role card: `Main · Steins;Gate`, preceded by the dub
 * language when `showLanguage`. The role and title are the character's in its
 * best-known anime.
 *
 * @returns The line, or `''` when nothing is known
 */
export const getRoleLine = (
  { anime, language }: PersonVoice,
  showLanguage: boolean
): string => {
  const [first] = anime
  return [
    showLanguage ? language : '',
    first ? capitalize(first.role) : '',
    first?.title ?? '',
  ]
    .filter(Boolean)
    .join(' · ')
}
