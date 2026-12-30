/**
 * How the localizers look words up, on the server or in the browser.
 *
 * @module domains/search/utils/localize-row/words
 */
import { format } from '@shared/i18n/messages'
import type { Values } from '@shared/i18n/translate/util'

export interface Words {
  /** A text of ours, keyed by its English. */
  text: (english: string, values?: Values) => string
  /** A closed catalog value; unknown values come back unchanged. */
  value: (stored: string) => string
  /** A numeric text written as the page language does. */
  number: (english: string) => string
}

/** A catalog value, or else a label of ours. */
export const translateLabel = (words: Words, label: string): string => {
  const value = words.value(label)
  return value === label ? words.text(label) : value
}

/** English as written: the default of builders called without a language. */
export const PLAIN_WORDS: Words = {
  text: (english, values = {}) => format(english, values),
  value: (stored) => stored,
  number: (english) => english,
}
