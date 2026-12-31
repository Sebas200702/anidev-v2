/**
 * Who a page adds to a cast. Being named in a headline, or heard in a trailer,
 * makes nobody a new member.
 *
 * @module domains/news/utils/source-claims/joining
 */
import type { QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { JOB_LINE } from './credits'

/** `Emi Oka as Vera, a cleric`: a line of a list, told by what opens it. */
const LISTED = /^(?:\p{Lu}[\p{L}'.-]*\s){1,4}(?:as|plays) \p{Lu}/u
/** A headline that tells of cast beyond the known one. */
const MORE_CAST = /\b(?:more|new|additional) cast\b/i
/** A line that opens a cast list of its own news. */
const OPENS_CAST =
  /\b(?:cast (?:includes|members (?:include|are))|joins? the cast)\b.*:$/i
const OLD_CAST = /\b(?:returning|previously|already|stars)\b/i

/** The line that opens the list a paragraph is in, or the paragraph itself. */
export const introOf = (
  paragraphs: string[],
  at: number,
  isIntro: (text: string) => boolean
): string => {
  let first = at
  while (
    first > 0 &&
    (LISTED.test(paragraphs[first]) || JOB_LINE.test(paragraphs[first])) &&
    !isIntro(paragraphs[first])
  )
    first--
  return paragraphs[first]
}

/**
 * The line that announces the cast list at `at`, when the headline does: its
 * opening line, or the one before an embed that stands between.
 */
export const castIntroOf = (
  paragraphs: string[],
  at: number
): string | null => {
  let first = at
  while (first > 0 && LISTED.test(paragraphs[first])) first--
  const intro = paragraphs[first]
  const headline = paragraphs[0]
  if (first === at || !CAST_NEWS.test(headline) || OLD_CAST.test(intro)) {
    return null
  }
  if (OPENS_CAST.test(intro)) return intro
  // The headline is no line before it.
  const before = first > 1 ? paragraphs[first - 1] : ''
  const isAfterEmbed = intro.endsWith(':') && MORE_CAST.test(headline)
  return isAfterEmbed && MORE_CAST.test(before) ? before : null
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
