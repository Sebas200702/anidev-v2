/**
 * The catalog lines about the main work, only those that serve this news, in
 * the order they may be cut from the end. Context, never news: what belongs to
 * another season is left out, or named with its own title.
 *
 * @module domains/news/utils/story-input/context
 */
import { writtenDate } from './dates'
import { isEntryOfNews } from './held'
import { printLines } from './print-context'
import type {
  CatalogContext,
  CatalogSeason,
  DatedFact,
  NewsEvent,
  ReportedFacts,
} from './types'

type Part =
  'format' | 'print' | 'previous' | 'studio' | 'source' | 'cast' | 'staff'

const DEFAULT: Part[] = [
  'format',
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
  license: ['format', 'print', 'source'],
  cast: ['format', 'cast', 'studio', 'source'],
  staff: ['format', 'staff', 'studio', 'source'],
  music: ['format', 'previous', 'source'],
  // The new work is not in the catalog: its author's earlier one may be.
  'new-manga': ['source'],
}

const season = ({ title, from, episodes }: CatalogSeason) => {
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
): Record<Part, string[]> => {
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
      context.cast
        .slice(0, 4)
        .map((c) => `Cast of ${name}: ${c.actor} as ${c.character}.`)
    ),
    staff: own(context.staff.slice(0, 4).map((s) => `${s.role}: ${s.name}.`)),
  }
}

/** Already told as news, or known to be wrong for it. */
const isTold = (line: string, { claims, about }: ReportedFacts) =>
  about.some(({ value }) => line.includes(`: ${value}`)) ||
  claims.some(
    (claim) =>
      'text' in claim && line.includes(claim.text.split(': ').at(-1) as string)
  )

export const contextLines = (
  context: CatalogContext,
  facts: ReportedFacts
): string[] => {
  const {
    events: [event],
    work,
    season: number,
  } = facts
  const name = work ?? context.name
  const all = lines(
    context,
    name,
    isEntryOfNews(context, number),
    event === 'ending'
  )
  const parts = (event && BY_EVENT[event]) ?? DEFAULT
  return [...new Set(parts.flatMap((part) => all[part]))].filter(
    (line) => !isTold(line, facts)
  )
}

/** Dates of earlier seasons, which a draft may tell as past. */
export const contextDates = (context: CatalogContext): DatedFact[] =>
  context.previous.flatMap(({ title, from }) =>
    from ? [{ role: 'premiere' as const, value: from, subject: title }] : []
  )
