/**
 * Turns a story into the news writer's input. Pure.
 *
 * @module domains/news/utils/story-input/util
 */
import { isUsableLink } from '@news/utils/news-links'
import { aboutValue } from './about'
import { isAnimeNews } from './about-text'
import { withinBudget } from './budget'
import { contextDates, contextLines } from './context'
import { contextConflicts } from './context-conflicts'
import { againstCatalog } from './held'
import { mainClaim, newsValues } from './main-claim'
import { mergeFacts } from './merge'
import { unsaid } from './repeated'
import { reportedFacts } from './sentences'
import type {
  Claim,
  DatedFact,
  ReportedFacts,
  StoryEntry,
  StoryInput,
  StoryMaterial,
} from './types'

export const NEWS_LANGUAGE = 'en'

const nameOf = (entry: StoryEntry): string | null => {
  const name = entry.data?.title ?? entry.data?.name
  return typeof name === 'string' && name ? name : null
}

/**
 * The linked entry, the main one first. The scraper gives 1 to ids and 0.9 to
 * long titles; a title of one word gets 0.75 and stays out.
 */
const linkedEntry = (entries: StoryEntry[]) =>
  entries
    .filter((entry) => isUsableLink(entry) && nameOf(entry))
    .sort(
      (a, b) =>
        Number(b.isMain) - Number(a.isMain) || b.confidence - a.confidence
    )[0]

const datesOf = (claims: Claim[], novelty: Claim['novelty']) =>
  claims.flatMap((claim) =>
    claim.kind === 'date' &&
    (claim.isContext ? 'new' : claim.novelty) === novelty
      ? [claim.date]
      : []
  )

/** Dates of the work's past, told only as past. */
const pastOf = (facts: ReportedFacts): DatedFact[] => {
  const { about, work } = facts
  const [started, died] = [
    isAnimeNews(facts) ? null : aboutValue(about, 'started'),
    aboutValue(about, 'died'),
  ]
  const subject = work ?? ''
  return [
    ...(started
      ? [{ role: 'premiere' as const, value: started, subject }]
      : []),
    ...(died ? [{ role: 'event' as const, value: died, subject }] : []),
  ]
}

/** Lower case words only: a headline capitalizes names and jobs alike. */
const JOB =
  /\b((?:(?:horror|manga|anime|voice|film|music|character|sound|art|game) )*(?:creator|artist|director|author|actor|actress|composer|producer|animator|writer|designer|illustrator|singer)) (.+?) (?:dies|has died|passes away|passed away)\b/i

/** `Horror Manga Creator X Dies`: what X was. */
const deadRoleOf = (
  signals: StoryMaterial['signals'],
  { events, work }: ReportedFacts
): string | null => {
  if (events[0] !== 'death' || !work) return null
  const found = signals
    .map(({ title }) => JOB.exec(title))
    .find((match) => match?.[2] === work)
  return found?.[1].toLowerCase() ?? null
}

/** The catalog lines of an article written from its pages. */
export const readCatalog = (material: StoryMaterial): StoryInput['input'] =>
  buildStoryInput(material, mergeFacts(material.signals)).input

/**
 * @param read - The verified claims of the source pages, instead of the facts
 *   the scraper labelled. Quoted from a page, the main claim is confirmed.
 */
export const buildStoryInput = (
  material: StoryMaterial,
  read?: ReportedFacts
): StoryInput => {
  const merged = read ?? mergeFacts(material.signals)
  const entry = linkedEntry(material.entries)
  const context = (entry?.isMain && entry.context) || null
  // What a page tells as new stays new: the catalog is often filled by the
  // same news.
  const facts = read
    ? merged
    : { ...merged, claims: againstCatalog(merged, context) }
  const found = mainClaim(facts, context)
  const main =
    read && found.isFound ? { ...found, isConfirmed: true, why: '' } : found
  const trailer = facts.claims.find(
    (claim) => claim.kind === 'trailer' && claim.novelty === 'new'
  )
  // No source sentence goes to a model, the headline included.
  const news = main.isFound ? reportedFacts(facts, newsValues(facts)) : []
  const written = withinBudget(
    news,
    context ? unsaid(contextLines(context, facts, !!read), news) : []
  )
  return {
    ...facts,
    main,
    conflicts: [
      ...facts.conflicts,
      ...(context ? contextConflicts(context, facts) : []),
    ],
    trailerId: trailer?.kind === 'trailer' ? trailer.text : null,
    dates: datesOf(facts.claims, 'new'),
    catalogDates: [
      ...datesOf(facts.claims, 'background'),
      ...pastOf(facts),
      ...(context ? contextDates(context) : []),
    ],
    sourceNames: [
      ...new Set(material.signals.map((signal) => signal.sourceName)),
    ].slice(0, 10),
    subject: (entry && nameOf(entry)) ?? facts.work ?? facts.titles[0] ?? null,
    hasMainAnime: entry?.isMain === true && entry.type === 'anime',
    deadRole: deadRoleOf(material.signals, facts),
    input: {
      storyType: material.type,
      language: NEWS_LANGUAGE,
      facts: written.facts,
      catalog: written.catalog,
      // No outlet name reaches the writer: none announced anything.
      sources: [],
    },
  }
}
