/**
 * What a page tells of an earlier season's team, or of another episode or part, taken
 * out of what the author of the news reads. A model tells it as of the new one.
 *
 * @module domains/news/utils/past-team/util
 */
import { piecesOf } from '@news/utils/prune-draft/pieces'
import type { NewsEvent } from '@news/utils/story-input'
import { withoutOtherEpisodes } from './episode'
import { withoutOtherParts } from './part'

const PAST = new RegExp(
  [
    String.raw`\b(?:took over|retained their roles?|returned to animate|`,
    '(?:animated|directed) the (?:first|second|third|fourth|',
    'previous) season|(?:first|second|third|fourth|',
    String.raw`previous)[- ]season director|season \d director|anime by studio|`,
    String.raw`director of episodes)\b`,
  ].join(''),
  'i'
)
/** A sentence that also tells of what comes is kept. */
const COMING = [
  'will',
  'returns',
  '(?:is|are) returning',
  '(?:new|next|final|upcoming) season',
]
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']
/** Opens the list of who made what ran. */
const LIST = /\bstaff\b[^.:]*\bincluded\b[^.]*:$/i
const ROLE = /^[A-Z][A-Za-z -]{2,40}: \S/

const comingOf = (season: string | null) => {
  const number = Number(/\d+/.exec(season ?? '')?.[0])
  const named = number
    ? [`season ${number}`, `${ORDINALS[number - 1]} season`]
    : []
  return new RegExp(String.raw`\b(?:${[...COMING, ...named].join('|')})\b`, 'i')
}

export const withoutPastTeam = <
  Page extends { paragraphs: string[]; date?: string },
>(
  given: readonly Page[],
  events: readonly NewsEvent[],
  season: string | null
): Page[] => {
  const others = withoutOtherParts(given)
  const pages = given.map((page, at) => ({ ...page, paragraphs: others[at] }))
  if (!events.includes('new-season')) {
    return pages.map((page) => ({
      ...page,
      paragraphs: withoutOtherEpisodes(page.paragraphs),
    }))
  }
  const coming = comingOf(season)
  const isPast = (piece: string) =>
    LIST.test(piece) || (PAST.test(piece) && !coming.test(piece))

  return pages.map((page) => {
    let isListed = false
    // Emptied, not removed: a paragraph is cited by its place.
    const paragraphs = page.paragraphs.map((paragraph) => {
      if (isListed && ROLE.test(paragraph)) return ''
      isListed = LIST.test(paragraph)
      const pieces = piecesOf([paragraph])
      const kept = pieces.filter((piece) => !isPast(piece))
      return kept.length === pieces.length ? paragraph : kept.join(' ')
    })
    return { ...page, paragraphs }
  })
}
