/**
 * Who a page adds to a cast. Being named in a headline, or heard in a trailer,
 * makes nobody a new member.
 *
 * @module domains/news/utils/source-claims/joining
 */
import type { QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'

/** `Emi Oka as Vera, a cleric`: a line of a list, told by what opens it. */
const LISTED = /^(?:\p{Lu}[\p{L}'.-]*\s){1,4}as \p{Lu}/u

/** The line that opens the list a paragraph is in, or the paragraph itself. */
export const introOf = (
  paragraphs: string[],
  at: number,
  isIntro: (text: string) => boolean
): string => {
  let first = at
  while (
    first > 0 &&
    LISTED.test(paragraphs[first]) &&
    !isIntro(paragraphs[first])
  )
    first--
  return paragraphs[first]
}

const JOINS =
  /\b(?:join(?:s|ed|ing)?|casts|(?:is|are|was|were) cast|cast as|add(?:s|ed|ing|itional)?|newly|more cast|replac(?:es|ed|ing)|takes over|new (?:[\w-]+ )?(?:cast|members?|voices?|actors?|actress(?:es)?|characters?))\b/i
const CAST_NEWS =
  /\b(?:casts?\b(?! (?:event|comments))|joins?\b|voice actors?\b)/i

export const isJoining = (
  { paragraphs }: SourcePage,
  { paragraph }: QuotedClaim,
  sentence: string
): boolean =>
  JOINS.test(sentence) ||
  JOINS.test(introOf(paragraphs, paragraph - 1, (text) => JOINS.test(text))) ||
  CAST_NEWS.test(paragraphs[0])
