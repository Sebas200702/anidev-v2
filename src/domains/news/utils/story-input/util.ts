/**
 * Turns a story into the news writer's input. Pure.
 *
 * @module domains/news/utils/story-input/util
 */
import { withinBudget } from './budget'
import { catalogFacts, linkedEntries, nameOf } from './catalog'
import { contextConflicts, contextDates, contextLines } from './context'
import { mergeFacts } from './merge'
import { plainLine } from './plain'
import { reportedFacts } from './sentences'
import type { StoryInput, StoryMaterial } from './types'

export const NEWS_LANGUAGE = 'en'

const headlinesOf = ({ signals }: StoryMaterial) =>
  signals.map((signal) => ({
    source: signal.sourceName,
    title: plainLine(signal.title, 300),
  }))

/** The headline's own name of the work is no claim by itself. */
const workSupport = ({ work }: { work: string | null }) =>
  work && work.split(' ').length <= 12
    ? [{ id: 'w', text: `Title of the work: ${work}.` }]
    : []

/** One headline at most: the writer needs the event, not the source's words. */
const headlineText = ({ signals }: StoryMaterial): string[] => {
  const signal = signals.find(
    (item) => (item.facts as { language?: unknown })?.language === 'en'
  )
  const title = plainLine((signal ?? signals[0])?.title ?? '', 300)
  return title
    ? [`Headline of one report (reference only, never copy it): ${title}`]
    : []
}

export const buildStoryInput = (material: StoryMaterial): StoryInput => {
  const facts = mergeFacts(material.signals)
  const entries = linkedEntries(material.entries)
  const names = material.signals.map((signal) => signal.sourceName)
  const reported = reportedFacts(facts)
  const main = entries.find((entry) => entry.isMain)
  const context = main?.context
  const { facts: written, catalog } = withinBudget(
    [...reported.map((fact) => fact.text), ...headlineText(material)],
    [
      ...entries.flatMap(catalogFacts),
      ...(context ? contextLines(context, facts.events[0]) : []),
    ]
  )
  return {
    ...facts,
    conflicts: [
      ...facts.conflicts,
      ...(context ? contextConflicts(context, facts) : []),
    ],
    catalogDates: context ? contextDates(context) : [],
    support: [
      ...written.flatMap(({ id }, index) => {
        const text = reported[index]?.support
        return text ? [{ id, text }] : []
      }),
      ...workSupport(facts),
    ],
    headlines: headlinesOf(material),
    sourceNames: [...new Set(names)].slice(0, 10),
    subject:
      (entries[0] && nameOf(entries[0])) ??
      facts.work ??
      facts.titles[0] ??
      null,
    hasMainAnime: entries[0]?.isMain === true && entries[0].type === 'anime',
    input: {
      storyType: material.type,
      language: NEWS_LANGUAGE,
      facts: written,
      catalog,
      // No outlet name reaches the writer: none announced anything.
      sources: [],
    },
  }
}
