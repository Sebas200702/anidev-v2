/**
 * The one text cleaner for everything sent to a model.
 *
 * @module lib/ai/sanitize/clean
 */

export const MAX_FIELD_LENGTH = 4000

const MARKUP = /<!--[\s\S]*?-->|<\/?[a-zA-Z][^<>]*>/g
/** Control characters, tabs and line breaks aside. */
const CONTROLS = /(?![\t\n])\p{Cc}/gu
/** Zero width, direction and tag characters, and hidden selectors. */
const INVISIBLE = /\p{Cf}|\p{Variation_Selector}/gu

export const cleanText = (text: string, max = MAX_FIELD_LENGTH): string => {
  let clean = text.replace(INVISIBLE, '').replace(CONTROLS, ' ')
  // Removing one tag can join the pieces of another.
  let previous: string
  do {
    previous = clean
    clean = clean.replace(MARKUP, '')
  } while (clean !== previous)
  // By code point, so no surrogate pair is cut.
  return clean.length > max ? [...clean].slice(0, max).join('') : clean
}

/** Changes a value before it is cleaned; `key` is its property name. */
export type Replace = (value: unknown, key: string) => unknown

const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' &&
  value !== null &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value))

/** Every string of a JSON-like value, cleaned. */
export const cleanDeep = (
  value: unknown,
  replace: Replace = (same) => same,
  key = ''
): unknown => {
  const next = replace(value, key)
  if (typeof next === 'string') return cleanText(next)
  if (Array.isArray(next)) {
    return next.map((item) => cleanDeep(item, replace, key))
  }
  if (!isPlain(next)) return next
  return Object.fromEntries(
    Object.entries(next).map(([name, item]) => [
      name,
      cleanDeep(item, replace, name),
    ])
  )
}
