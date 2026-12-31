/**
 * The titles of other works a text names: in quotes with their capitals, or as
 * a line of our catalog gives them. `Death Note` in a career is no death. Pure.
 *
 * @module domains/news/utils/support/other-titles
 */
import { FIRST_PERSON } from '@news/utils/source-claims/stands-words'
import type { Told } from '@news/utils/source-claims/supported'
import { PREMISE_LINE } from '@news/utils/source-claims/titles'
import { holds } from '@news/utils/source-claims/words'

const QUOTED = /["“]([^"“”]+)["”]/g
/** Two words or more in capitals, small words between them aside. */
const RUN = new RegExp(
  [
    String.raw`\p{Lu}[\p{L}\p{M}\d'’-]*(?: (?:(?:of|the|a|an|and|in|on|to|no|`,
    String.raw`ga|wo|ni) )*\p{Lu}[\p{L}\p{M}\d'’-]*)+`,
  ].join(''),
  'gu'
)

const isTitled = (text: string) =>
  !FIRST_PERSON.test(text) &&
  text.split(/\s+/).every((word) => word.length < 4 || /^\P{Ll}/u.test(word))

/** @returns Finds them in one sentence of prose, never in a headline */
export const otherTitles = ({ input }: Told) => {
  const lines = [...(input?.catalog ?? [])]
    .map(({ text }) => text)
    .filter((text) => !PREMISE_LINE.test(text))
  return (sentence: string): string[] => [
    ...[...sentence.matchAll(QUOTED)].map(([, name]) => name).filter(isTitled),
    ...Array.from(sentence.matchAll(RUN), ([name]) => name).filter((name) =>
      lines.some((line) => holds(line, name))
    ),
  ]
}
