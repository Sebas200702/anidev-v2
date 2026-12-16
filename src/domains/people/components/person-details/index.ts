/**
 * Public exports for the person page composer.
 *
 * @module domains/people/components/person-details
 */

export { default as PersonDetails } from './person-details.astro'
export {
  formatBirthday,
  getDecadeBars,
  getPersonAbout,
  getPersonInfoRows,
} from './facts'
export {
  getCreditCount,
  getPersonKicker,
  getPersonStat,
  getPersonSubtitle,
  getPersonTabAvailability,
  getPersonTabs,
  isVoiceActor,
} from './helpers'
export type * from './types'
