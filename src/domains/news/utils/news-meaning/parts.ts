/**
 * Cours and parts a text names, and names made of nothing else.
 *
 * @module domains/news/utils/news-meaning/parts
 */
const NUMBERS: Record<string, number> = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
}
const PART =
  /\b(?:(?:cours?|part) (\d)|(first|second|third|fourth|[1-4](?:st|nd|rd|th)) (?:cours?|part|half))\b/gi

/** @returns The number of each cour or part a text names, as often as it does */
export const allPartsIn = (text: string): number[] =>
  [...text.matchAll(PART)].map(
    ([, number, word = '']) =>
      NUMBERS[word.toLowerCase()] ?? Number.parseInt(number ?? word, 10)
  )

export const partsIn = (text: string): number[] => [
  ...new Set(allPartsIn(text)),
]

const COUNT =
  'first|second|third|fourth|fifth|sixth|final|last|new|next|\\d+(?:st|nd|rd|th)'
/** `the second cour`, `Season 3`, `Part II`. */
const PLACE = new RegExp(
  String.raw`\b(?:(?:${COUNT}) )?(?:season|cours?|part|half)(?: (?:\d+|[ivx]+|one|two|three|four))?\b`,
  'gi'
)
const FILLER = /\b(?:the|of|and|anime|tv|series)\b|[^\p{L}\p{N}]+/giu

/**
 * `Season 3 Cour 2` names no work. `86`, `Mob Psycho 100` and
 * `Part 5: Golden Wind` do: something else is left.
 */
export const isNameless = (name: string): boolean => {
  const rest = name.replace(PLACE, ' ')
  return rest !== name && !rest.replace(FILLER, '')
}
