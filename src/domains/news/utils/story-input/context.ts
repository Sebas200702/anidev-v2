/**
 * The catalog lines about the main work, only those that serve this news, in
 * the order they may be cut from the end. Context, never news: what belongs to
 * another season is left out, or named with its own title.
 *
 * @module domains/news/utils/story-input/context
 */
import { roleGroup } from './keys'
import { sameName } from './clashes'
import { overlaps, writtenDate } from './dates'
import { isEntryOfNews } from './held'
import type {
  CatalogContext,
  CatalogSeason,
  Claim,
  DatedFact,
  NewsEvent,
  ReportedFacts,
} from './types'

type Part = 'format' | 'previous' | 'studio' | 'source' | 'cast' | 'staff'

const DEFAULT: Part[] = [
  'format',
  'previous',
  'studio',
  'source',
  'cast',
  'staff',
]

const BY_EVENT: Partial<Record<NewsEvent, Part[]>> = {
  death: [],
  business: [],
  license: ['source'],
  cast: ['format', 'cast', 'studio', 'source'],
  staff: ['format', 'staff', 'studio', 'source'],
  music: ['format', 'previous', 'source'],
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
  isOfNews: boolean
): Record<Part, string[]> => {
  const { source, sourceTitle } = context
  const own = (values: string[]) => (isOfNews ? values : [])
  const work = sourceTitle
    ? `Source work: ${sourceTitle} (${source?.toLowerCase() ?? 'manga'}).`
    : source &&
      source.toLowerCase() !== 'original' &&
      `Adapted from: ${source.toLowerCase()}.`
  return {
    format: own(context.format ? [`Type of ${name}: ${context.format}.`] : []),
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
const isTold = (line: string, claims: Claim[]) =>
  claims.some(
    (claim) =>
      'text' in claim && line.includes(claim.text.split(': ').at(-1) as string)
  )

export const contextLines = (
  context: CatalogContext,
  { events: [event], work, season: number, claims }: ReportedFacts
): string[] => {
  const name = work ?? context.name
  const all = lines(context, name, isEntryOfNews(context, number))
  const parts = (event && BY_EVENT[event]) ?? DEFAULT
  return [...new Set(parts.flatMap((part) => all[part]))].filter(
    (line) => !isTold(line, claims)
  )
}

/** Dates of earlier seasons, which a draft may tell as past. */
export const contextDates = (context: CatalogContext): DatedFact[] =>
  context.previous.flatMap(({ title, from }) =>
    from ? [{ role: 'premiere' as const, value: from, subject: title }] : []
  )

/** "January 7 at 24:00" is January 8: outlets keep the broadcaster's day. */
const isLateNight = (said: string, ours: string) => {
  const year = said.startsWith('-') ? ours.slice(0, 4) : said.slice(0, 4)
  const next = Date.parse(`${year}${said.slice(-6)}`) + 24 * 60 * 60 * 1000
  return /-\d\d-\d\d$/.test(said) && Date.parse(ours) === next
}

/**
 * Our entry of the announced season against the news: only that entry can
 * contradict it, an earlier season may differ.
 */
export const contextConflicts = (
  { announced, studios }: CatalogContext,
  { claims }: ReportedFacts
): string[] => {
  if (!announced) return []
  const { from } = announced
  return claims.flatMap((claim) => {
    if (claim.kind === 'studio' && studios.length) {
      return studios.some((studio) => sameName(studio, claim.text))
        ? []
        : [
            `The studio differs: ${claim.text} (news) vs ${studios[0]} (our catalog)`,
          ]
    }
    const isStart =
      claim.kind === 'date' && roleGroup(claim.date.role) === 'premiere'
    return isStart &&
      from &&
      !overlaps(claim.date.value, from) &&
      !isLateNight(claim.date.value, from)
      ? [
          `The date differs: ${writtenDate(claim.date.value)} (news) vs ` +
            `${writtenDate(from)} (our catalog)`,
        ]
      : []
  })
}
