/**
 * Reads the remembered chapter language from untrusted input.
 *
 * @module domains/manga/utils/manga-language-preference/util
 */

const LANGUAGE_TAG = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8}){0,2}$/

/**
 * @param value - Raw `?lang=` or cookie value
 * @returns The value when it looks like a BCP-47 tag, otherwise `undefined`
 */
export const parseLanguagePreference = (
  value: string | null | undefined
): string | undefined => (value && LANGUAGE_TAG.test(value) ? value : undefined)

/**
 * The language to request: the explicit `?lang=` wins over the remembered one.
 */
export const pickRequestedLanguage = (
  explicit: string | null | undefined,
  remembered: string | null | undefined
): string | undefined =>
  parseLanguagePreference(explicit) ?? parseLanguagePreference(remembered)
