/**
 * Turns a story into the news writer's input. Pure.
 *
 * @module domains/news/utils/story-input/util
 */
import { catalogFacts, linkedEntries, nameOf } from './catalog'
import { writtenDate } from './dates'
import { mergeFacts } from './merge'
import { plainLine } from './plain'
import type { ReportedFacts, StoryInput, StoryMaterial } from './types'

export const NEWS_LANGUAGE = 'en'

const numbered = (prefix: string, texts: string[]) =>
  texts.slice(0, 40).map((text, index) => ({
    id: `${prefix}${index + 1}`,
    text,
  }))

const reportedTexts = (facts: ReportedFacts) => [
  ...facts.dates.map((d) => `Date given in the news: ${writtenDate(d)}.`),
  ...facts.cast.map((credit) => `Cast credit: ${credit}.`),
  ...facts.staff.map((credit) => `Staff credit: ${credit}.`),
  ...(facts.trailerId ? ['A trailer video was published.'] : []),
  ...facts.titles.map((title) => `Name quoted by the news: "${title}".`),
]

/** One headline at most: the writer needs the event, not the source's words. */
const headlineText = ({ signals }: StoryMaterial): string[] => {
  const signal = signals.find(
    (item) => (item.facts as { language?: unknown })?.language === 'en'
  )
  const first = signal ?? signals[0]
  const title = first ? plainLine(first.title, 300) : ''
  return title
    ? [
        `Headline of the report by ${first.sourceName} (reference only, ` +
          `never copy its wording): ${title}`,
      ]
    : []
}

export const buildStoryInput = (material: StoryMaterial): StoryInput => {
  const facts = mergeFacts(material.signals)
  const entries = linkedEntries(material.entries)
  const names = material.signals.map((signal) => signal.sourceName)
  const reported = reportedTexts(facts)
  const written = numbered('f', [...reported, ...headlineText(material)])
  return {
    ...facts,
    headlineFactId: written[reported.length]?.id ?? null,
    subject: (entries[0] && nameOf(entries[0])) ?? facts.titles[0] ?? null,
    hasMainAnime: entries[0]?.isMain === true && entries[0].type === 'anime',
    input: {
      storyType: material.type,
      language: NEWS_LANGUAGE,
      facts: written,
      catalog: numbered('c', entries.flatMap(catalogFacts)),
      sources: [...new Set(names)].slice(0, 10),
    },
  }
}
