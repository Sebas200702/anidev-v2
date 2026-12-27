/**
 * @module domains/news/utils/story-input/types
 */
import type { NewsWriterInput } from '@ai/agents'
import type { NewsEntityType } from '@news/types'

export interface StorySignal {
  sourceName: string
  /** The source's headline: never to be copied. */
  title: string
  /** `news_signal.facts` as stored, not yet trusted. */
  facts: unknown
}

export interface StoryEntry {
  type: NewsEntityType
  id: number
  confidence: number
  isMain: boolean
  /** The catalog tool's answer; `null` when it hides or lacks the entry. */
  data: Record<string, unknown> | null
  /** Set for the surely linked main work only. */
  context?: CatalogContext | null
}

export interface CatalogSeason {
  title: string
  /** `2025-04-05`; `null` without a full date. */
  from: string | null
  to: string | null
  episodes: number | null
}

/** What our catalog holds about the main work: context, never news. */
export interface CatalogContext {
  name: string
  format: string | null
  studios: string[]
  /** `Manga`, `Light novel`, `Original`… */
  source: string | null
  sourceTitle: string | null
  genres: string[]
  themes: string[]
  demographics: string[]
  previous: CatalogSeason[]
  /** The entry not yet aired, when the catalog has it. */
  announced: Omit<CatalogSeason, 'to'> | null
  cast: { character: string; actor: string }[]
  staff: { role: string; name: string }[]
}

export interface StoryMaterial {
  type: NewsWriterInput['storyType']
  signals: StorySignal[]
  entries: StoryEntry[]
}

/** What happened, heaviest first: the first one of a story is the news. */
export const NEWS_EVENTS = [
  'death',
  'new-season',
  'new-title',
  'new-anime',
  'film',
  'new-manga',
  'ending',
  'delay',
  'premiere',
  'stream',
  'trailer',
  'music',
  'cast',
  'staff',
  'license',
  'business',
] as const
export type NewsEvent = (typeof NEWS_EVENTS)[number]

export const DATE_ROLES = [
  'premiere',
  'broadcast',
  'film',
  'stream',
  'event',
  'release',
  'announcement',
] as const
export type DateRole = (typeof DATE_ROLES)[number]

export interface DatedFact {
  role: DateRole
  /** `2027-01-15`, `--04-10`, `2027-01`, `2027-winter` or `2027`. */
  value: string
  /** The work, season or volume the date is about. */
  subject: string
  /** `11:30 p.m. JST`. */
  time?: string
}

export interface Song {
  artist: string
  song: string
  /** `opening`, `ending`, `insert` or empty. */
  slot: string
}

/** Facts of the sources, equal ones merged. */
export interface ReportedFacts {
  events: NewsEvent[]
  work: string | null
  /** `3` or `final`. */
  season: string | null
  /** The new title, when the news is one. */
  eventName: string | null
  announcedBy: string | null
  /** `part 2`, `cour 2`. */
  part: string | null
  nativeTitle: string | null
  studio: string | null
  /** `region` may be empty. */
  streaming: { service: string; region: string }[]
  licensor: string | null
  dates: DatedFact[]
  songs: Song[]
  /** The source speaks of a theme song and names nothing. */
  hasUnnamedSongs: boolean
  cast: string[]
  staff: string[]
  titles: string[]
  trailerId: string | null
  conflicts: string[]
}

export interface StoryInput extends ReportedFacts {
  input: NewsWriterInput
  /** What the facts support without any headline. */
  support: NewsWriterInput['facts']
  /** Each source's headline, to see whether two outlets agree. */
  headlines: { source: string; title: string }[]
  sourceNames: string[]
  /** What the story is about, for the plain template. */
  subject: string | null
  /** Main link is an anime, so the page can show its songs. */
  hasMainAnime: boolean
  /** Dates of earlier seasons: allowed only when told as past. */
  catalogDates: DatedFact[]
}
