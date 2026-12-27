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
  getCharacterStat,
  getCharacterTabAvailability,
  getCharacterTabs,
} from './helpers'
export { getCharacterProfile } from './facts'
export type * from './types'
