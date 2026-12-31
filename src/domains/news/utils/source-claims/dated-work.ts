/**
 * A dated fact of the work and of nobody: its year and every name of it stand
 * in one paragraph of a page, and the sentence speaks of no person.
 *
 * @module domains/news/utils/source-claims/dated-work
 */
import { creditClaims } from './credits'
import { namesIn } from './knowledge'
import { knownPeople } from './names'
import type { Told } from './supported'
import { titlesOf } from './titles'
import { holds, wordsOf } from './words'

const YEAR = /\b(?:19|20)\d\d\b/
const PERSONAL = new RegExp(
  [
    String.raw`\b(?:he|she|his|her|him|they|their|director|writer|author|`,
    String.raw`creator|composer|singer|artist|actor|actress|cast|staff|member|`,
    String.raw`producer|designer|editor|mangaka|health)\b`,
  ].join(''),
  'i'
)
/** `by Ken Abe`, `Abe's`: somebody, listed or not. */
const AUTHORS = /\bby ((?:\p{Lu}[\p{L}\p{M}'-]+ ){1,3}\p{Lu}[\p{L}\p{M}'-]+)/gu

export const datedWork = (story: Told, pages: readonly string[]) => {
  const credits = creditClaims([{ number: 1, paragraphs: [...pages] }]).flatMap(
    ({ kind, value }) => (kind === 'studio' ? [] : [value])
  )
  const people = [
    ...knownPeople(story),
    ...credits,
    ...pages.flatMap((text) =>
      [...text.matchAll(AUTHORS)].map(([, name]) => name)
    ),
  ].filter((name) => !titlesOf(story).some((title) => holds(title, name)))
  // Any part of a person's name is that person.
  const personal = new Set(people.flatMap(wordsOf))
  const paragraphs = pages.map((text) => new Set(wordsOf(text)))
  return (sentence: string): boolean => {
    if (!YEAR.test(sentence) || PERSONAL.test(sentence)) return false
    const needed = [...namesIn(sentence), ...(sentence.match(/\d+/g) ?? [])]
    return (
      !needed.some((word) => personal.has(word)) &&
      paragraphs.some((said) =>
        needed.every((word) => wordsOf(word).every((part) => said.has(part)))
      )
    )
  }
}
