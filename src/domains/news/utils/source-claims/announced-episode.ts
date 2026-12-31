/**
 * The one new episode a page surely announces, read by code: a story does not
 * end because a model misspelled the line that tells it. Pure.
 *
 * @module domains/news/utils/source-claims/announced-episode
 */
import type { QuotedClaim, Reading } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import type { NewsEvent } from '@news/utils/story-input'
import { shortTitle } from './episode'
import { episodeTitles } from './episode-words'
import { EVENT_OF } from './to-claim'
import { verifyClaim } from './verify'
import { holds, wordsOf } from './words'

/** One of them, never `New Episodes`. */
const HEADLINE = /\b(?:new|another|extra|bonus|special)\b.*\b(?:episode|ova)\b/i
const ANNOUNCES = /\b(?:announced|revealed|confirmed|will|gets?)\b/i
/** `Foo Anime Gets New Episode`: the series stands before the verb. */
const SERIES =
  /^(.+?)(?: (?:tv )?(?:anime|series))* (?:to get|will get|gets|receives|adds|announces|reveals)\b/i

export interface Announced {
  title: string
  /** Its head, unless the series has that name. */
  short: string
  /** The paragraph that announces it, from 1. */
  paragraph: number
}

/** @returns The one episode announced, if that is sure */
export const announcedIn = (
  paragraphs: readonly string[]
): Announced | null => {
  const [headline = '', ...rest] = paragraphs
  if (!HEADLINE.test(headline)) return null
  const at = rest.findIndex((text) => episodeTitles(text).length > 0)
  const opening = rest[at] ?? ''
  const [title, ...others] = new Set(episodeTitles(opening))
  if (!title || others.length || !ANNOUNCES.test(opening)) return null
  const series = headline.replace(/['‘’"“”][^'‘’"“”]+['’"”]/g, '')
  return { title, short: shortTitle(title, series), paragraph: at + 2 }
}

const claimOf = ({ number, paragraphs }: SourcePage): QuotedClaim | null => {
  const found = announcedIn(paragraphs)
  const [, about] = SERIES.exec(paragraphs[0] ?? '') ?? []
  if (!found || !about) return null
  const { title, paragraph } = found
  const quote = piecesOf([paragraphs[paragraph - 1]]).find((piece) =>
    holds(piece, title)
  )
  return quote
    ? {
        novelty: 'new',
        kind: 'new-episode',
        value: title,
        extras: { about },
        source: number,
        paragraph,
        quote,
      }
    : null
}

/** Known already and of another kind, it is no news of this page. */
const isUsable = (main: QuotedClaim, pages: readonly SourcePage[]) => {
  if (main.novelty !== 'new' && main.kind !== 'new-episode') return false
  const claim = verifyClaim(main, pages)
  return claim?.novelty === 'new' && EVENT_OF[claim.kind] !== undefined
}

/**
 * The same reading with the main claim of the page, when the model gave none
 * that stands. One of another event is left as it is.
 */
export const withAnnounced = <Read extends Reading>(
  reading: Read,
  pages: readonly SourcePage[],
  events: readonly NewsEvent[]
): Read => {
  const { main } = reading
  const isOther = main?.novelty === 'new' && main.kind !== 'new-episode'
  if (isOther || events.includes('new-season')) return reading
  if (main && isUsable(main, pages)) return reading
  const [claim, ...others] = pages.flatMap((page) => claimOf(page) ?? [])
  const isSame = ({ value }: QuotedClaim) =>
    wordsOf(value).join(' ') === wordsOf(claim.value).join(' ')
  return claim && others.every(isSame) ? { ...reading, main: claim } : reading
}
