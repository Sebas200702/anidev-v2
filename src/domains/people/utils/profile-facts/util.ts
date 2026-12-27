/**
 * Cleaning of the profile values the sources store as free text.
 *
 * @module domains/people/utils/profile-facts/util
 */
const UNKNOWN = /^(?:unknown|n\/a|none|[?\s-]+)$/i
/** AniList writes an open range as `17-`. */
const OPEN_RANGE = /(\d)-(?=$|\s*[(,;])/g

/** Whether a stored value says anything. */
export const isKnownValue = (value: string | null | undefined): boolean => {
  const text = value?.trim() ?? ''
  return text !== '' && !UNKNOWN.test(text)
}

/** `17-` prints `17+`; unknown ages print nothing. */
export const formatAge = (age: string | null | undefined): string =>
  isKnownValue(age) ? (age ?? '').trim().replace(OPEN_RANGE, '$1+') : ''

/** A two-letter country code as its English name; anything else as stored. */
export const formatCountry = (country: string | null | undefined): string => {
  const text = country?.trim() ?? ''
  if (!/^[A-Z]{2}$/.test(text)) return isKnownValue(text) ? text : ''
  return new Intl.DisplayNames(['en'], { type: 'region' }).of(text) ?? text
}
