/**
 * The few catalog facts about the linked entries. Never a synopsis or a list:
 * the entry's page shows those.
 *
 * @module domains/news/utils/story-input/catalog
 */
import type { StoryEntry } from './types'

/** The scraper gives 1 to ids and 0.9 to long titles; one word gets 0.75. */
const MIN_CONFIDENCE = 0.9
const MAX_ENTRIES = 2

export const nameOf = (entry: StoryEntry): string | null => {
  const name = entry.data?.title ?? entry.data?.name
  return typeof name === 'string' && name ? name : null
}

export const linkedEntries = (entries: StoryEntry[]): StoryEntry[] =>
  entries
    .filter((entry) => entry.confidence >= MIN_CONFIDENCE && nameOf(entry))
    .sort(
      (a, b) =>
        Number(b.isMain) - Number(a.isMain) || b.confidence - a.confidence
    )
    .slice(0, MAX_ENTRIES)

export const catalogFacts = (entry: StoryEntry): string[] => {
  const name = nameOf(entry) as string
  const { titleEnglish, titleJapanese, year } = entry.data ?? {}
  if (entry.type === 'character') return [`Character: ${name}.`]
  if (entry.type === 'staff') return [`Person: ${name}.`]
  return [
    `Title of the ${entry.type}: ${name}.`,
    ...(typeof titleEnglish === 'string' && titleEnglish
      ? [`English title of ${name}: ${titleEnglish}.`]
      : []),
    ...(typeof titleJapanese === 'string' && titleJapanese
      ? [`Native title of ${name}: ${titleJapanese}.`]
      : []),
    ...(typeof year === 'number' && year
      ? [`The ${entry.type} "${name}" is from ${year}.`]
      : []),
  ]
}
