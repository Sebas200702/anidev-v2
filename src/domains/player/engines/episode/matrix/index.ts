/**
 * Public exports for the language matrix unit.
 *
 * @module domains/player/engines/episode/matrix
 */
export * from './types'
export { REASON_OTHER_CUT } from './constants'
export { pickMode } from './pick-mode'
export { buildLanguageMatrix } from './util'
export { buildLanguageChoices } from './choices'
export type { LanguageChoices } from './choices'
