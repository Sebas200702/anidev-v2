/**
 * What the sources' dead may not be given, and when a text that does not name
 * them still needs a person. Pure.
 *
 * @module domains/news/utils/deceased/role
 */
import { isDeceased } from './util'

const NAMES = /\p{Lu}[\p{L}\p{M}'’-]+(?: \p{Lu}[\p{L}\p{M}'’-]+){1,3}/gu
/** A present or a new part in something. */
const ROLE = new RegExp(
  [
    String.raw`\b(?:voices|voicing|voice of|is the|new|plays?|playing|`,
    String.raw`reprises?|returns?|returning|joins?|will|directs|directing|`,
    String.raw`performs|sings|provides?|takes over|stars?)\b`,
  ].join(''),
  'i'
)
/** It tells the death, or who comes after. */
const DEATH =
  /\b(?:died|dies|death|passed away|late|posthum\w*|in memory|succeed\w*|replac\w*)\b/i

/** Does the sentence give a present role to somebody the pages call dead? */
export const givesDeadRole = (sentence: string, pages: string[]): boolean =>
  ROLE.test(sentence) &&
  !DEATH.test(sentence) &&
  (sentence.match(NAMES) ?? []).some((name) => isDeceased(name, pages))

const BREAK = /(?<=[.!?])\s+(?=\p{Lu})/u
const JOBS = [
  /\bdirect(?:s|ed|ing|or|ion)\b/i,
  /\b(?:music|composer|composed)\b/i,
  /\b(?:script|screenplay|series composition)\b/i,
  /\bcharacter design/i,
]
/** `voice of Ran Mori`, `as Ran Mori`: the part played. */
const PART =
  /\b(?:as|voice of|voiced|voices) (\p{Lu}[\p{L}\p{M}'’-]+(?: \p{Lu}[\p{L}\p{M}'’-]+)*)/gu

/** Does the text speak of a job or part the pages tie to this person? */
const speaksOfRole = (name: string, text: string, pages: string[]) => {
  const said = pages
    .flatMap((page) => page.split(BREAK))
    .filter((sentence) => sentence.includes(name.split(' ').at(-1) as string))
  return said.some(
    (sentence) =>
      JOBS.some((job) => job.test(sentence) && job.test(text)) ||
      [...sentence.matchAll(PART)].some(([, part]) => text.includes(part))
  )
}

const OPEN = ' (not named, but the text speaks of a role tied to this death)'

/** Those of the dead a text names, or leaves a role of. */
export const deadInText = (
  names: string[],
  text: string,
  pages: string[]
): string[] =>
  names.flatMap((name) => {
    if (text.includes(name.split(' ').at(-1) as string)) return [name]
    return speaksOfRole(name, text, pages) ? [`${name}${OPEN}`] : []
  })
