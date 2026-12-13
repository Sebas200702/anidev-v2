/**
 * Public exports for the chapter language preference unit.
 *
 * @module domains/manga/utils/manga-language-preference
 */
export {
  MANGA_LANGUAGE_COOKIE,
  MANGA_LANGUAGE_COOKIE_MAX_AGE,
} from './constants'
export { parseLanguagePreference, pickRequestedLanguage } from './util'
