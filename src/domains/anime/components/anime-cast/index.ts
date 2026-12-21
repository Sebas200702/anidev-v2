/**
 * Public exports for the detail-page cast section.
 *
 * @module domains/anime/components/anime-cast
 */

export { default as AnimeCast } from './anime-cast.astro'
export {
  buildCastLanguageCss,
  getCastLanguages,
  pickJapaneseVoiceActor,
  pickVoiceActor,
  toCastLanguageId,
} from './helpers'
export type { CastLanguage } from './types'
