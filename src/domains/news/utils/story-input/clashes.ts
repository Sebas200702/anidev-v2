/**
 * Where sources disagree. Neither value is certain, so both leave the facts
 * and the doubt shows them.
 *
 * @module domains/news/utils/story-input/clashes
 */
import { byCodeUnit } from '@utils/code-unit-order'

export interface Sourced<T> {
  source: string
  value: T
}

/** "Ryōta" and "Ryota" are one name. */
export const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')

export const sameName = (a: string, b: string) => {
  const [mine, theirs] = [a, b].map((name) => fold(name).replace(/ /g, ''))
  return mine.includes(theirs) || theirs.includes(mine)
}

/** "Kudo, Rei" is "Rei Kudo", and "Ryou" is "Ryo". */
export const nameKey = (text: string) =>
  (fold(text).match(/[\p{L}\p{N}]+/gu) ?? [])
    .map((word) => word.replace(/ou|oo/g, 'o').replace(/uu/g, 'u'))
    .sort(byCodeUnit)
    .join(' ')

/** One line per pair of sources whose values have nothing in common. */
export const disagreements = (
  label: string,
  reads: Sourced<string[]>[],
  agree: (a: string, b: string) => boolean = (a, b) => fold(a) === fold(b),
  show: (value: string) => string = (value) => value
): string[] =>
  reads.flatMap((a, index) =>
    reads.slice(index + 1).flatMap((b) => {
      const isClash =
        a.source !== b.source &&
        a.value.length > 0 &&
        b.value.length > 0 &&
        !a.value.some((x) => b.value.some((y) => agree(x, y)))
      return isClash
        ? [
            `Sources disagree on ${label}: ${a.value.map(show).join(', ')} ` +
              `(${a.source}) vs ${b.value.map(show).join(', ')} (${b.source})`,
          ]
        : []
    })
  )
