/**
 * A known fact told as news, and words that need a fact: a plural, a relation
 * to another work, a season, a premiere.
 *
 * @module domains/news/utils/news-meaning/claims
 */
import type { Claim, StoryInput } from '@news/utils/story-input'

export type Told = Pick<
  StoryInput,
  'claims' | 'events' | 'season' | 'relation' | 'work' | 'eventName'
>

export const KNOWN =
  /\b(already|previously|earlier|known|returning|returns?|reprises?|before)\b/i
const NEWS =
  /\b(new|newly|announc\w+|reveal\w*|confirm\w*|unveil\w*|joins?|joined|added)\b/i
const EARLIER = /\b(?:already|previously|earlier|first|before) \w+ed\b/gi

/** Words of a sentence that would tell this claim. */
const wordOf = (claim: Claim): string => {
  if (claim.kind === 'song') return claim.song.song || claim.song.artist
  if (claim.kind === 'stream') return claim.service
  if (claim.kind === 'date' || claim.kind === 'trailer') return ''
  return claim.text.split(': ').at(-1) as string
}

/** @returns What the sentence tells as news and the sources call known. */
export const oldAsNews = (sentence: string, { claims }: Told): string[] => {
  const isKnown =
    KNOWN.test(sentence) && !NEWS.test(sentence.replace(EARLIER, ''))
  if (isKnown) return []
  const lower = sentence.toLowerCase()
  const told = claims
    .filter((claim) => claim.novelty !== 'background')
    .map(wordOf)
  return claims
    .filter(
      ({ novelty, isContext }) =>
        novelty === 'background' && (!isContext || NEWS.test(sentence))
    )
    .map(wordOf)
    .filter(
      (value) =>
        value && !told.includes(value) && lower.includes(value.toLowerCase())
    )
}

const STARTS = ['premiere', 'broadcast', 'film', 'stream']

const RULES: [RegExp, (story: Told) => boolean][] = [
  [
    /\b(?:cast|voice) (?:members|actors)\b/gi,
    ({ claims }) => claims.filter(({ kind }) => kind === 'cast').length > 1,
  ],
  [
    /\b(?:theme|opening|ending|insert) (?:songs|themes)\b/gi,
    ({ claims }) => claims.filter(({ kind }) => kind === 'song').length > 1,
  ],
  // Heard in a trailer, or known for years: nobody joined.
  [
    /\bjoin(?:s|ed|ing)?\b/gi,
    ({ claims }) =>
      claims.some(
        ({ kind, novelty }) =>
          novelty === 'new' && ['cast', 'staff', 'studio'].includes(kind)
      ),
  ],
  // Nobody left a job: the page just lists it.
  [/\b(?:previously|already) (?:worked|served|joined)\b/gi, () => false],
  [/\b(?:connected|related|linked|tied) to\b/gi, () => false],
  [
    /\b(?:new|next|upcoming|another) season\b/gi,
    ({ events, season }) => events.includes('new-season') || season !== null,
  ],
  [
    /\b(?:premiere date|release date)s?\b/gi,
    ({ claims }) =>
      claims.some(
        (claim) => claim.kind === 'date' && claim.date.role !== 'announcement'
      ),
  ],
  [
    /\b(?:will|set to|scheduled to|slated to) (?:premiere|air|debut)\b/gi,
    ({ claims, events }) =>
      events.includes('premiere') ||
      claims.some(
        (claim) => claim.kind === 'date' && STARTS.includes(claim.date.role)
      ),
  ],
  // A video weeks old reads as today's unless it is the news.
  [
    /\b(?:fresh|brand[- ]new|new (?:trailer|teaser|promo(?:tional)? video|video))\b/gi,
    ({ events }) => events.includes('trailer'),
  ],
]
const RELATION = /\b(sequel|prequel|spin-?off|remake)\b/gi

const plain = (text: string) => text.toLowerCase().replace(/-/g, '')

/** @returns Words of the text that no fact stands behind. */
export const wordsWithoutFact = (text: string, story: Told): string[] => {
  const { relation, work, eventName } = story
  const names = plain(`${relation ?? ''} ${work ?? ''} ${eventName ?? ''}`)
  return [
    ...RULES.flatMap(([words, holds]) =>
      holds(story) ? [] : [...text.matchAll(words)].map(([found]) => found)
    ),
    ...[...text.matchAll(RELATION)]
      .map(([found]) => found)
      .filter((found) => !names.includes(plain(found))),
  ]
}
