/**
 * @module domains/news/utils/story-input/types
 */
import type { CatalogContext } from './catalog-types'
import type { AboutFact, Claim } from './claim-types'
import type { NewsWriterInput } from '@ai/agents'
import type { NewsEntityType } from '@news/types'

export interface StorySignal {
  sourceName: string
  /** The source's headline: never to be copied. */
  title: string
  /** `news_signal.facts` as stored, not yet trusted. */
  facts: unknown
  url?: string
  publishedAt?: Date | null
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
  'new-episode',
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
  /** `sequel`, `spin-off`, `installment 2`: only when a headline says it. */
  relation: string | null
  /** `manga`, `light novel`… of the work, or of what starts. */
  medium: string | null
  /** The new title, or the name of what starts. */
  eventName: string | null
  announcedBy: string | null
  /** `part 2`, `episode 5`. */
  part: string | null
  nativeTitle: string | null
  licensor: string | null
  /** What the sources call the video of the news. */
  video?: string
  /** Other names the sources give the work. */
  aliases?: string[]
  /** People a source says have died: named in no claim. */
  deceased?: string[]
  /** Who reports the event with this season, relation, part and name. */
  eventOutlets: string[]
  claims: Claim[]
  about: AboutFact[]
  titles: string[]
  conflicts: string[]
}

/** What the story stands on. */
export interface MainClaim {
  /** `false`: the page gives nothing new for its own headline. */
  isFound: boolean
  isConfirmed: boolean
  /** For the editor: what is missing, or who alone says it. */
  why: string
  /** Words a sentence telling it would hold. */
  terms: string[]
}

export interface StoryInput extends ReportedFacts {
  input: NewsWriterInput
  main: MainClaim
  sourceNames: string[]
  /** Every title the catalog has for the main work of the news. */
  entryTitles?: string[]
  /** What the story is about, for the plain template. */
  subject: string | null
  /** Main link is an anime, so the page can show its songs. */
  hasMainAnime: boolean
  /** What the dead person was, as a headline says it. */
  deadRole?: string | null
  /** Set only when the trailer is news. */
  trailerId: string | null
  /** The dates a text may tell. */
  dates: DatedFact[]
  /** Dates of earlier seasons: allowed only when told as past. */
  catalogDates: DatedFact[]
}

export type * from './catalog-types'
export * from './claim-types'
