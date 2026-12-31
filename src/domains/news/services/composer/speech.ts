/**
 * Somebody's own words told as if they were ours: a comment that lost its
 * quotation marks, or a quote that names no speaker. Pure.
 *
 * @module domains/news/services/composer/speech
 */
const QUOTED = /["“][^"”]*["”]/g
const FIRST_PERSON = new RegExp(
  [
    String.raw`(?<!\b(?:Part|Act|Season|Volume|Chapter|Book) )\bI (?=\p{Ll})|`,
    String.raw`\bI['’](?:m|ve|ll|d)\b|\b(?:my|we|our|us|myself)\b|`,
    String.raw`\bWe(?: (?=\p{Ll})|['’])`,
  ].join(''),
  'u'
)

export const isSpeech = (sentence: string): boolean => {
  const ours = sentence.replace(QUOTED, ' ')
  if (FIRST_PERSON.test(ours)) return true
  // Nothing is left beside the quote: nobody says it.
  return ours !== sentence && !/\p{L}/u.test(ours)
}
