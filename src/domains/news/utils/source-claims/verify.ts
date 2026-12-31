/**
 * What the reader claims, against the paragraph it quotes. A claim whose quote
 * is not there, or does not hold the value, is dropped.
 *
 * @module domains/news/utils/source-claims/verify
 */
import type { ClaimKind, QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { givesOrders } from '@news/utils/model-orders'
import { datedValue } from './dated'
import { sentencesAround } from './doubt'
import { keptExtras } from './extras'
import { isDate, TELLS } from './kinds'
import { castIntroOf, introOf, isJoining } from './joining'
import { holds } from './words'

/** Words that say a fact is not of today: in its sentence, or its quote. */
const KNOWN =
  /\b(?:previously|already|earlier (?:announced|revealed|confirmed)|returning|reprising|reprises?)\b/i
const OLDER = /\b(?:first|previous|earlier) season\b/i

/** "The previously announced Foo anime" tells which work, not old news. */
const OF_WORK =
  /\bpreviously[- ]announced (?:[^\s.,;]+ ){0,6}?(?:anime|series|film|movie|project|adaptation)\b/gi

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

/**
 * A page lists the whole staff and cast below its news: only what a paragraph
 * announces is new, wherever else it stands.
 */
const isAnnounced = (
  { paragraphs }: SourcePage,
  { paragraph, kind }: QuotedClaim,
  value: string,
  lead: string
) => {
  const tells = (text: string) => text === lead || TOLD.test(text)
  const intro = introOf(paragraphs, paragraph - 1, tells)
  return (
    tells(intro) ||
    (kind === 'cast' && castIntroOf(paragraphs, paragraph - 1) !== null) ||
    paragraphs.some((text) => tells(text) && holds(text, value))
  )
}

/** A page's "voices the the hero" is quoted without the slip. */
const once = (text: string) => text.replace(/\b(the|a|an|of|to) \1\b/gi, '$1')

const MAX_LIST_LINE = 120

/**
 * The paragraph that holds the quote: the named one, else a line of the list it
 * opens, which models count as part of it.
 */
const paragraphOf = ({ paragraphs }: SourcePage, claim: QuotedClaim) => {
  const has = (at: number) => holds(once(paragraphs[at] ?? ''), claim.quote)
  const named = claim.paragraph - 1
  if (has(named)) return claim.paragraph
  if (!paragraphs[named]?.endsWith(':')) return null
  for (let at = named + 1; at < paragraphs.length; at++) {
    if (paragraphs[at].length > MAX_LIST_LINE) return null
    if (has(at)) return at + 1
  }
  return null
}

/** Where the claim stands, and its value as the quote gives it. */
const placeOf = (claim: QuotedClaim, pages: readonly SourcePage[]) => {
  const { kind, quote } = claim
  const page = pages.find(({ number }) => number === claim.source)
  const at = page && paragraphOf(page, claim)
  if (!page || !at) return null
  const paragraph = once(page.paragraphs[at - 1])
  const { sentence, isDoubted } = sentencesAround(paragraph, quote)
  if (isDoubted || TELLS[kind]?.test(sentence) === false) return null
  // A stage or a concert on YouTube is no service that has the series.
  if (kind === 'streaming' && OCCASION.test(sentence)) return null
  // A trailer's value is its work, which the sentence rarely names again.
  const given = kind === 'trailer' ? page.paragraphs.join('\n') : quote
  const value = isDate(kind)
    ? datedValue(claim.value, quote)
    : holds(given, claim.value) && claim.value
  if (!value || givesOrders(value)) return null
  return { page, sentence, value, at }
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
  const { kind, value: named, extras: said } = claim
  const isPerson = kind === 'cast' || kind === 'staff'
  // "cast|Foo|about=Foo" names no person.
  if (isPerson && said.about?.toLowerCase() === named.toLowerCase()) return null
  const place = placeOf(claim, pages)
  if (!place) return null
  const { page, sentence, value, at } = place
  const found = { ...claim, paragraph: at }
  const extras = keptExtras(found, page, sentence, lead !== '')
  if (!extras) return null
  // The main claim is new unless its own words say otherwise.
  const told = (lead ? sentence : claim.quote).replace(OF_WORK, '')
  const isKnown = KNOWN.test(told) || OLDER.test(claim.quote)
  const isUnsaid =
    claim.novelty === 'background' || !isAnnounced(page, found, value, lead)
  const isListed =
    !isKnown &&
    ((lead !== '' && isUnsaid) ||
      (claim.kind === 'cast' && !isJoining(page, found, sentence)))
  return {
    ...found,
    value,
    extras,
    novelty: isKnown || isListed ? 'background' : 'new',
    ...(isListed && { isListed }),
  }
}
