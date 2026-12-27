/**
 * Turns a story into the news writer's input. Pure.
 *
 * @module domains/news/utils/story-input/util
 */
import { withinBudget } from './budget'
import { contextConflicts, contextDates, contextLines } from './context'
import { againstCatalog } from './held'
import { mainClaim, newsValues } from './main-claim'
import { mergeFacts } from './merge'
import { reportedFacts } from './sentences'
import type {
  Claim,
  ReportedFacts,
  StoryEntry,
  StoryInput,
  StoryMaterial,
} from './types'

export const NEWS_LANGUAGE = 'en'
/** The scraper gives 1 to ids and 0.9 to long titles; one word gets 0.75. */
const MIN_CONFIDENCE = 0.9

const nameOf = (entry: StoryEntry): string | null => {
  const name = entry.data?.title ?? entry.data?.name
  return typeof name === 'string' && name ? name : null
}

/** The surely linked entry, the main one first. */
const linkedEntry = (entries: StoryEntry[]) =>
  entries
    .filter((entry) => entry.confidence >= MIN_CONFIDENCE && nameOf(entry))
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
  const written = withinBudget(
    // No source sentence goes to a model, the headline included.
    main.isFound ? reportedFacts(facts, newsValues(facts)) : [],
    // Read on its pages, an article tells only what stands there.
    context && !read ? contextLines(context, facts) : []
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
      ...(context ? contextDates(context) : []),
    ],
    sourceNames: [
      ...new Set(material.signals.map((signal) => signal.sourceName)),
    ].slice(0, 10),
    subject: (entry && nameOf(entry)) ?? facts.work ?? facts.titles[0] ?? null,
    hasMainAnime: entry?.isMain === true && entry.type === 'anime',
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
