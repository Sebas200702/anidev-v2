/**
 * The catalog lines about the main work, only those that serve this news, in
 * the order they may be cut from the end. Context, never news: what belongs to
 * another season is left out, or named with its own title.
 *
 * @module domains/news/utils/story-input/context
 */
import { writtenDate } from './dates'
import { isEntryOfNews } from './held'
import { knownPeople, MAX_KNOWN } from './known-people'
import { premiseLines } from './premise'
import { printLines } from './print-context'
import type {
  CatalogContext,
  CatalogSeason,
  DatedFact,
  NewsEvent,
  ReportedFacts,
} from './types'

type Part =
  | 'format'
  | 'premise'
  | 'print'
  | 'previous'
  | 'studio'
  | 'source'
  | 'cast'
  | 'staff'

const DEFAULT: Part[] = [
  'format',
  'premise',
  'print',
  'previous',
  'studio',
  'source',
  'cast',
  'staff',
]

const BY_EVENT: Partial<Record<NewsEvent, Part[]>> = {
  death: [],
  business: [],
  license: ['format', 'premise', 'print', 'source'],
  cast: ['format', 'premise', 'cast', 'studio', 'source'],
  staff: ['format', 'premise', 'staff', 'studio', 'source'],
  music: ['format', 'premise', 'previous', 'source'],
  // The new work is not in the catalog: its author's earlier one may be.
  'new-manga': ['source'],
}

const season = ({ title, from, episodes }: CatalogSeason) => {
  // A film or a special is no earlier season.
  if (episodes === 1) return ''
  const aired = from ? ` aired ${writtenDate(from)}` : ''
  const count = episodes ? `, ${episodes} episodes` : ''
  return aired || count ? `Earlier: ${title}${aired}${count}.` : ''
}

const lines = (
  context: CatalogContext,
  name: string,
  /** The entry is the very season or film of the news. */
  isOfNews: boolean,
  isEnding: boolean
): Record<Exclude<Part, 'premise'>, string[]> => {
  const { source, sourceTitle } = context
  const { print } = context
  // A printed work has no seasons: its entry is always the one of the news.
  const own = (values: string[]) => (isOfNews || print ? values : [])
  const work = sourceTitle
    ? `Source work: ${sourceTitle} (${source?.toLowerCase() ?? 'manga'}).`
    : source &&
      source.toLowerCase() !== 'original' &&
      `Adapted from: ${source.toLowerCase()}.`
  return {
    format: own(context.format ? [`Type of ${name}: ${context.format}.`] : []),
    print: print ? printLines(name, print, isEnding) : [],
    previous: context.previous.slice(-3).map(season).filter(Boolean),
    studio: own(
      context.studios.length
        ? [`Studio of ${name}: ${context.studios.join(', ')}.`]
        : []
    ),
    source: work ? [work] : [],
    cast: own(
      context.cast.map((c) => `Cast of ${name}: ${c.actor} as ${c.character}.`)
    ),
    staff: own(context.staff.map((s) => `${s.role}: ${s.name}.`)),
  }
}

/** Already told as news, or known to be wrong for it. */
const isTold = (line: string, { claims, about }: ReportedFacts) =>
  about.some(({ value }) => line.includes(`: ${value}`)) ||
  claims.some(
    (claim) =>
      'text' in claim && line.includes(claim.text.split(': ').at(-1) as string)
  )

/** @param isRead - Told from its pages: no cast or staff, and the premise. */
export const contextLines = (
  context: CatalogContext,
  facts: ReportedFacts,
  isRead = false
): string[] => {
  const {
    events: [event],
    work,
    season: number,
  } = facts
  const name = work ?? context.name
  const all = {
    ...lines(context, name, isEntryOfNews(context, number), event === 'ending'),
    premise: isRead ? premiseLines(context, name, facts) : [],
  }
  const parts = ((event && BY_EVENT[event]) ?? DEFAULT).filter(
    (part) => !isRead || (part !== 'cast' && part !== 'staff')
  )
  // With those the sources name, few people in all.
  let left = MAX_KNOWN - knownPeople(facts).length
  return [
    ...new Set(
      parts.flatMap((part) => {
        // A premise is prose: a name in it repeats nothing.
        if (part === 'premise') return all.premise
        const untold = all[part].filter((line) => !isTold(line, facts))
        if (part !== 'cast' && part !== 'staff') return untold
        const kept = untold.slice(0, left)
        left -= kept.length
        return kept
      })
    ),
  ]
}

/** Dates of earlier seasons, which a draft may tell as past. */
export const contextDates = (context: CatalogContext): DatedFact[] =>
  context.previous.flatMap(({ title, from }) =>
    from ? [{ role: 'premiere' as const, value: from, subject: title }] : []
  )
