/**
 * The people a sentence names. A capitalized name nothing tells apart from a
 * person counts as one.
 *
 * @module domains/news/utils/source-claims/names
 */
import { PEOPLE_WORDS } from './ordinary'
import { without } from './strip'
import type { Told } from './supported'
import { thingsOf, titlesOf } from './titles'
import { COMMON } from './vocabulary'
import { holds, wordsOf } from './words'

const RUN =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]+|\p{Lu}[\p{L}\p{M}\d]*(?:[ -]\p{Lu}[\p{L}\p{M}\d]*)*/gu

export interface Named {
  name: string
  /** `false`: one unknown word that opens a sentence, maybe no name. */
  isSure: boolean
}

/** Who the verified claims name, the announcer included. */
export const knownPeople = ({ claims, announcedBy }: Told): string[] => [
  ...claims.flatMap((claim) => {
    if (claim.kind === 'song') return [claim.song.artist]
    return claim.kind === 'cast' || claim.kind === 'staff'
      ? [claim.text.split(': ').at(-1) as string]
      : []
  }),
  ...(announcedBy && /^\p{Lu}(?!he )/u.test(announcedBy) ? [announcedBy] : []),
]

/** Every name that lets a sentence stand by itself. */
export const namesOfStory = (story: Told): string[] => [
  ...titlesOf(story),
  ...knownPeople(story),
  ...story.claims.flatMap((claim) => {
    if (claim.kind === 'stream') return [claim.service]
    return claim.kind === 'studio' ? [claim.text] : []
  }),
]

/** Capitalized words in a row, without the ordinary ones among them. */
export const runsIn = (text: string, isOrdinary: (word: string) => boolean) =>
  [...text.matchAll(RUN)].flatMap(({ 0: run, index }) =>
    wordsOf(run)
      .map((word) => (isOrdinary(word) ? '|' : word))
      .join(' ')
      .split('|')
      .map((name) => ({ name: name.trim(), isFirst: index === 0 }))
      .filter(({ name }) => name)
  )

const isPlain = (word: string) => COMMON.has(word) || PEOPLE_WORDS.has(word)

/**
 * Whether a sentence names a work or somebody by itself, so that it leans on
 * no sentence before it.
 */
export const standsAlone = (text: string, known: string[]): boolean => {
  const trimmed = text.replace(/^[^\p{L}\p{N}]+/u, '')
  return (
    known.some((name) => holds(trimmed, name)) ||
    runsIn(trimmed, isPlain).some(
      ({ name, isFirst }) =>
        !isFirst ||
        name.includes(' ') ||
        known.some((other) => holds(other, name))
    )
  )
}

export const peopleReader = (
  story: Told,
  /** Everything given, to know the words it writes in lower case. */
  given: readonly string[],
  /** A headline or a heading capitalizes its words. */
  isTitle: boolean
) => {
  const titles = titlesOf(story)
  const things = thingsOf(story)
  const known = knownPeople(story).filter(Boolean)
  const lower = new Set(
    given.flatMap((text) => text.match(/(?<![\p{L}\p{M}])\p{Ll}+/gu) ?? [])
  )
  return (sentence: string): Named[] => {
    const text = without(sentence, titles).replace(/^[^\p{L}\p{N}|]+/u, '')
    const own = known.filter((name) => holds(text, name))
    const others = runsIn(
      without(text, known),
      (word) => isPlain(word) || (isTitle && lower.has(word))
    ).filter(
      ({ name, isFirst }) =>
        known.some((full) => holds(full, name)) ||
        !(
          things.some((thing) => holds(thing, name)) ||
          (isFirst && !name.includes(' ') && lower.has(name))
        )
    )
    return [
      ...own.map((name) => ({ name, isSure: true })),
      ...others.map(({ name, isFirst }) => ({
        name,
        isSure: !isFirst || name.includes(' '),
      })),
    ]
  }
}
