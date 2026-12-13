/**
 * Public exports for the character page composer.
 *
 * @module domains/people/components/character-details
 */

export { default as CharacterDetails } from './character-details.astro'
export {
  countVoiceActors,
  getCharacterInfoRows,
  getCharacterKicker,
  getCharacterProfile,
  getCharacterStat,
  getCharacterTabAvailability,
  getCharacterTabs,
} from './helpers'
export type * from './types'
