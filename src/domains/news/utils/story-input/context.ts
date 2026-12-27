/**
 * The catalog lines about the main work, only those that serve this news, in
 * the order they may be cut from the end. Context, never news.
 *
 * @module domains/news/utils/story-input/context
 */
import { sameName } from './clashes'
import { writtenDate } from './dates'
import type {
  CatalogContext,
  CatalogSeason,
  DatedFact,
  NewsEvent,
  ReportedFacts,
} from './types'

type Part =
  | 'format'
  | 'announced'
  | 'previous'
  | 'studio'
  | 'source'
  | 'premise'
  | 'cast'
  | 'staff'

const DEFAULT: Part[] = [
  'format',
  'announced',
  'previous',
  'studio',
  'source',
  'premise',
  'cast',
  'staff',
]

const BY_EVENT: Partial<Record<NewsEvent, Part[]>> = {
  death: [],
  business: [],
  license: ['source', 'premise'],
  cast: ['format', 'cast', 'announced', 'studio', 'source'],
  staff: ['format', 'staff', 'studio', 'source'],
  music: ['format', 'announced', 'previous', 'source', 'premise'],
  'new-manga': ['source', 'premise'],
}

const list = (label: string, values: string[]) =>
  values.length ? `${label}: ${values.slice(0, 4).join(', ')}` : ''

const season = ({ title, from, to, episodes }: CatalogSeason) => {
  const end = to ? ` to ${writtenDate(to)}` : ''
  const aired = from ? ` aired ${writtenDate(from)}${end}` : ''
  const count = episodes ? `, ${episodes} episodes` : ''
  return aired || count ? `Earlier: ${title}${aired}${count}.` : ''
}

const lines = (context: CatalogContext): Record<Part, string[]> => {
  const { name, announced, source, sourceTitle } = context
  const premise = [
    list('Genres', context.genres),
    list('themes', context.themes),
    list('audience', context.demographics),
  ].filter(Boolean)
  const work = sourceTitle
    ? `Source work: ${sourceTitle} (${source?.toLowerCase() ?? 'manga'}).`
    : source && `Adapted from: ${source.toLowerCase()}.`
  return {
    format: context.format ? [`Type of ${name}: ${context.format}.`] : [],
    // No date of ours for the announced season: only the news dates it.
    announced: announced
      ? [
          `Our entry for the upcoming season: ${announced.title}` +
            `${announced.episodes ? `, ${announced.episodes} episodes` : ''}.`,
        ]
      : [],
    previous: context.previous.slice(-3).map(season).filter(Boolean),
    studio: context.studios.length
      ? [`Studio of ${name}: ${context.studios.join(', ')}.`]
      : [],
    source: work ? [work] : [],
    premise: premise.length ? [`${premise.join('; ')}.`] : [],
    cast: context.cast
      .slice(0, 4)
      .map((c) => `Cast of ${name}: ${c.actor} as ${c.character}.`),
    staff: context.staff.slice(0, 4).map((s) => `${s.role}: ${s.name}.`),
  }
}

export const contextLines = (
  context: CatalogContext,
  event: NewsEvent | undefined
): string[] => {
  const all = lines(context)
  const parts = (event && BY_EVENT[event]) ?? DEFAULT
  return [...new Set(parts.flatMap((part) => all[part]))]
}

/** Dates of earlier seasons, which a draft may tell as past. */
export const contextDates = (context: CatalogContext): DatedFact[] =>
  context.previous.flatMap(({ title, from, to }) =>
    [from, to].flatMap((value) =>
      value ? [{ role: 'premiere' as const, value, subject: title }] : []
    )
  )

/**
 * Our entry of the announced season against the news: only that entry can
 * contradict it, an earlier season may differ.
 */
export const contextConflicts = (
  { announced, studios }: CatalogContext,
  { studio, dates }: ReportedFacts
): string[] => {
  if (!announced) return []
  const premiere = dates.find(
    (d) => d.role === 'premiere' || d.role === 'broadcast'
  )
  const isOtherDay =
    premiere?.value.length === 10 &&
    announced.from !== null &&
    premiere.value !== announced.from
  return [
    ...(studio && studios.length && !studios.some((s) => sameName(s, studio))
      ? [`The studio differs: ${studio} (news) vs ${studios[0]} (our catalog)`]
      : []),
    ...(isOtherDay && premiere && announced.from
      ? [
          `The date differs: ${writtenDate(premiere.value)} (news) vs ` +
            `${writtenDate(announced.from)} (our catalog)`,
        ]
      : []),
  ]
}
