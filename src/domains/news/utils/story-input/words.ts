/**
 * Small pieces of a sentence.
 *
 * @module domains/news/utils/story-input/words
 */
import { writtenDate } from './dates'

export const capital = (text: string) =>
  `${text[0].toUpperCase()}${text.slice(1)}`

/** A title may bring its own full stop. */
export const closed = (text: string) =>
  /[.!?]$/.test(text) ? text : `${text}.`

export const sentence = (text: string) => closed(capital(text))

/** `a, b and c`. */
export const joined = (values: string[]) =>
  values.length > 1
    ? `${values.slice(0, -1).join(', ')} and ${values.at(-1)}`
    : values.join()

/** `on January 7, 2027`, `in April 2027`. */
export const onDate = (value: string) =>
  `${/-\d\d-\d\d$/.test(value) ? 'on' : 'in'} ${writtenDate(value)}`
