/**
 * What the sources report, as one value: a draft written from it is not
 * written again for a row that says the same.
 *
 * @module domains/news/utils/facts-mark/util
 */
import { createHash } from 'node:crypto'
import { mergeFacts } from '@news/utils/story-input/merge'
import type { StorySignal } from '@news/utils/story-input/types'

export const factsMark = (signals: StorySignal[]): string => {
  const { about, ...facts } = mergeFacts(signals)
  // Without any, the mark is the one drafts were stored with before.
  const told = about.length ? { ...facts, about } : facts
  return createHash('sha256').update(JSON.stringify(told)).digest('hex')
}
