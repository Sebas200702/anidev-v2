/**
 * What the sources report, as one value: a draft written from it is not
 * written again for a row that says the same.
 *
 * @module domains/news/utils/facts-mark/util
 */
import { createHash } from 'node:crypto'
import { mergeFacts } from '@news/utils/story-input/merge'
import type { StorySignal } from '@news/utils/story-input/types'
import { WRITING_VERSION } from './version'

export const factsMark = (signals: StorySignal[]): string => {
  const { about, aliases, deceased, video, ...facts } = mergeFacts(signals)
  // Without any, the mark is the one drafts were stored with before.
  const told = {
    ...facts,
    ...(about.length && { about }),
    ...(aliases?.length && { aliases }),
    ...(deceased?.length && { deceased }),
  }
  const hash = createHash('sha256').update(JSON.stringify(told)).digest('hex')
  return `${WRITING_VERSION}:${hash}`
}

const hashOf = (mark: string) => mark.split(':').at(-1)

/** Marks of before have no version. */
export const isSameFacts = (a: string, b: string): boolean =>
  hashOf(a) === hashOf(b)
