/**
 * What the reader claims, against the paragraph it quotes. A claim whose quote
 * is not there, or does not hold the value, is dropped.
 *
 * @module domains/news/utils/source-claims/verify
 */
import type { ClaimKind, QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { givesOrders } from '@news/utils/model-orders'
import { aboutOn } from './about'
import { datedValue } from './dated'
import { sentencesAround } from './doubt'
import { isDate, TELLS } from './kinds'
import { holds } from './words'

/** Words that say a fact is not of today: in its sentence, or its quote. */
const KNOWN =
  /\b(?:previously|already|earlier (?:announced|revealed|confirmed)|returning|reprising|reprises?)\b/i
const OLDER = /\b(?:first|previous|earlier) season\b/i

const OCCASION = /\b(?:stage|event|concert|panel|trailer|video|talk)\b/i
/** Words that say a paragraph announces something. */
const TOLD =
  /\b(?:announc|reveal|unveil|confirm|join|new\b|newly|add(?:s|ed|ing)?\b|will also|debut)\w*/i

/** Whether a text, a headline for one, gives the value of a claim. */
export const gives = (text: string, { kind, value }: QuotedClaim): boolean =>
  isDate(kind) ? datedValue(value, text) !== null : holds(text, value)

const IN_HEADLINE: Partial<Record<ClaimKind, RegExp>> = {
  ...TELLS,
  cast: /\bcast|star|voice|join/i,
  staff: /staff|direct|join/i,
  studio: /studio|staff/i,
  streaming: /stream|watch/i,
}
/** The headline names the value, or at least speaks of its kind. */
export const isOfHeadline = (text: string, claim: QuotedClaim): boolean =>
  gives(text, claim) || IN_HEADLINE[claim.kind]?.test(text) === true

/** `Emi Oka as Vera, a cleric`: a line of a list, told by what opens it. */
const LISTED = /^(?:\p{Lu}[\p{L}'.-]*\s){1,4}as \p{Lu}/u

/**
 * A page lists the whole staff and cast below its news: only what a paragraph
 * announces is new, wherever else it stands.
 */
const isAnnounced = (
  { paragraphs }: SourcePage,
  { paragraph }: QuotedClaim,
  value: string,
  lead: string
) => {
  const tells = (text: string) => text === lead || TOLD.test(text)
  let first = paragraph - 1
  while (
    first > 0 &&
    LISTED.test(paragraphs[first]) &&
    !tells(paragraphs[first])
  )
    first--
  return (
    tells(paragraphs[first]) ||
    paragraphs.some((text) => tells(text) && holds(text, value))
  )
}

/**
 * The free fields the page holds: the work anywhere on it, the rest beside
 * the quote. `null` when the claim cannot stand without its work: a date
 * needs one, and a side claim may be about another.
 */
const keptExtras = (
  { kind, extras: { about: named, ...others } }: QuotedClaim,
  { paragraphs }: SourcePage,
  sentence: string,
  isSide: boolean
): QuotedClaim['extras'] | null => {
  const about =
    named && !givesOrders(named) ? aboutOn(paragraphs.join('\n'), named) : null
  if (named && !about && (isDate(kind) || isSide)) return null
  const kept = Object.entries(others).filter(
    ([, text]) => !givesOrders(text) && holds(sentence, text)
  )
  return { ...Object.fromEntries(kept), ...(about && { about }) }
}

/** Where the claim stands, and its value as the quote gives it. */
const placeOf = (claim: QuotedClaim, pages: readonly SourcePage[]) => {
  const { kind, quote } = claim
  const page = pages.find(({ number }) => number === claim.source)
  const paragraph = page?.paragraphs[claim.paragraph - 1]
  if (!page || !paragraph || !holds(paragraph, quote)) return null
  const { sentence, isDoubted } = sentencesAround(paragraph, quote)
  if (isDoubted || TELLS[kind]?.test(sentence) === false) return null
  // A stage or a concert on YouTube is no service that has the series.
  if (kind === 'streaming' && OCCASION.test(sentence)) return null
  const value = isDate(kind)
    ? datedValue(claim.value, quote)
    : holds(quote, claim.value) && claim.value
  return value && !givesOrders(value) ? { page, sentence, value } : null
}

/**
 * @param lead - The paragraph of the main claim: what it names is the news.
 *   Without it the claim is taken for the main one.
 */
export const verifyClaim = (
  claim: QuotedClaim,
  pages: readonly SourcePage[],
  lead = ''
): QuotedClaim | null => {
  const place = placeOf(claim, pages)
  if (!place) return null
  const { page, sentence, value } = place
  const extras = keptExtras(claim, page, sentence, lead !== '')
  if (!extras) return null
  // The main claim is new unless its own words say otherwise.
  const isKnown =
    KNOWN.test(lead ? sentence : claim.quote) || OLDER.test(claim.quote)
  const isListed =
    !isKnown &&
    lead !== '' &&
    (claim.novelty === 'background' || !isAnnounced(page, claim, value, lead))
  return {
    ...claim,
    value,
    extras,
    novelty: isKnown || isListed ? 'background' : 'new',
    ...(isListed && { isListed }),
  }
}
