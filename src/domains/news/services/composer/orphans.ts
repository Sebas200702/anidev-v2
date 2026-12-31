/**
 * What a cut leaves behind: a sentence that only speaks of the one before it,
 * an "also" without its partner, a paragraph of one stray sentence. Pure.
 *
 * @module domains/news/services/composer/orphans
 */
import { wordsOf } from '@news/utils/source-claims/words'

const GROUP = '(?:staff|cast|crew|members?|others?|two|three|four|five)'
/** It speaks of several that somebody else named. */
const POINTS = new RegExp(
  [
    '^(?:Both|These|Those|They|Their|',
    `All (?:of (?:them|these|those)|(?:(?:the|other) )*${GROUP})|`,
    String.raw`The (?:two|three|four|five|pair|duo|trio|former|latter|others?))\b`,
  ].join('')
)
/** `Both songs`: the songs may stand further up than the last sentence. */
const COUNTED =
  /^(?:Both|These|Those|The (?:two|three|four)) (?:[\p{Ll}-]+ )?(\p{Ll}{3,})s\b/u

/**
 * @param hasFallen - Whether the sentence right before it was cut
 * @param standing - What is left before it
 */
export const isOrphan = (
  piece: string,
  hasFallen: boolean,
  fallen: readonly string[],
  standing: readonly string[]
): boolean => {
  if (hasFallen) return POINTS.test(piece)
  const [, noun] = COUNTED.exec(piece) ?? []
  const tells = (text: string) =>
    wordsOf(text).some((word) => word === noun || word === `${noun}s`)
  return !!noun && fallen.some(tells) && !standing.some(tells)
}

/** After a cut nothing is left to be `also`. */
export const unlinked = (piece: string): string =>
  /\bbut also\b/i.test(piece)
    ? piece
    : piece
        .replace(/^Also, (\p{L})/u, (_, first: string) => first.toUpperCase())
        .replace(/ also(?= \p{Ll})/u, '')

/**
 * @param isStray - Whether a cut left one sentence of it
 * @param merge - Two neighbours as one, or `null` when they may not be
 */
export const joinStray = <Part>(
  parts: readonly Part[],
  isStray: (part: Part) => boolean,
  merge: (before: Part, after: Part) => Part | null
): Part[] => {
  const out: Part[] = []
  let isOpen = false
  for (const part of parts) {
    const last = out.at(-1)
    const joined: Part | null | false =
      last !== undefined && (isOpen || isStray(part)) && merge(last, part)
    // One that opens the text joins what follows.
    isOpen = !joined && isStray(part)
    if (joined) out[out.length - 1] = joined
    else out.push(part)
  }
  return out
}
