/**
 * A text sentence by sentence, never cut at an abbreviation.
 *
 * @module domains/news/utils/prune-draft/pieces
 */
import { sentencesOf } from '@news/utils/news-doubts/sentences'
import { standsAlone } from '@news/utils/source-claims/names'

const CUT_SHORT =
  /(?:^|[\s("“])(?:(?:\p{Lu}\.)*\p{Lu}|Dr|Mr|Mrs|Ms|St|Jr|Vol|No|vs)\.$/u

/** `11:56 p.m. JST` is one time. */
const HOUR = /\b[ap]\.m\.$/
const ZONE = /^(?:JST|EDT|PDT|EST|PST|GMT)\b/

/** "Railgun F. The teaser": a surname never opens with these. */
const INITIAL = /(?:^|\s)\p{Lu}\.$/u
const OPENS = new RegExp(
  [
    String.raw`^(?:The|A|An|It|Its|This|These|That|Their|They|He|She|His|Her|`,
    String.raw`In|On|At|As|For|From|With|After|Before|Both|Two|Three|And|But) `,
  ].join(''),
  ''
)

const isCut = (last: string, part: string) =>
  (CUT_SHORT.test(last) && !(INITIAL.test(last) && OPENS.test(part))) ||
  (HOUR.test(last) && ZONE.test(part))

export const piecesOf = (texts: string[]): string[] =>
  texts.flatMap((text) => {
    const pieces: string[] = []
    for (const part of sentencesOf([text])) {
      const last = pieces.at(-1)
      if (last && isCut(last, part)) pieces[pieces.length - 1] += ` ${part}`
      else pieces.push(part)
    }
    return pieces
  })

/** Whether any of these sentences is this piece, or a part of it. */
export const isWrong = (piece: string, wrong: ReadonlySet<string>) =>
  wrong.has(piece) || sentencesOf([piece]).some((part) => wrong.has(part))

/**
 * A sentence falls by itself, or after one that fell, until one names the work
 * or somebody itself.
 */
export const falls = (
  piece: string,
  isBad: boolean,
  hasFallen: boolean,
  /** Titles and people of the story. */
  known: string[]
) => isBad || (hasFallen && !standsAlone(piece, known))
