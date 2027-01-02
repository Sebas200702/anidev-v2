/**
 * A plain draft of a few words is no article while its pages can still be read:
 * it waits like a failed reading and is stored only after the last one.
 *
 * @module domains/news/services/composer/short
 */
import type { NewsDraft } from '@news/types'
import type { Mode } from './blocker'
import type { StoryMaterial } from '@news/utils/story-input'
import { noteShort } from './tries'
import type { ReadStory } from './sources'

const MIN_WORDS = 40
/** Under these, only the outlets are named: the story waits without one. */
const MIN_STORED = 15

interface Waitable {
  mode: Mode
  previous: unknown
  signals: StoryMaterial['signals']
}

const wordsOf = ({ standfirst, body }: NewsDraft) =>
  [standfirst, ...body.map((part) => ('text' in part ? part.text : ''))]
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length

/** Of any draft: a few words are no article. */
export const isTooShort = (draft: NewsDraft) => wordsOf(draft) < MIN_WORDS

const waitsForMore = async (
  signals: StoryMaterial['signals'],
  { sources }: ReadStory,
  draft: NewsDraft
): Promise<boolean> => {
  if (!sources) return false
  if (draft.composedBy !== 'template') return false
  if (!isTooShort(draft)) return false
  const urls = signals.flatMap(({ url }) => (url ? [url] : []))
  return noteShort(urls, sources.pages)
}

/**
 * Only an automatic run of a story without a draft may wait.
 *
 * @returns The draft to store, or why nothing is stored now
 */
export const storable = async (
  { mode, previous, signals }: Waitable,
  read: ReadStory,
  draft: NewsDraft | null
): Promise<NewsDraft | 'too-few-facts' | 'waiting'> => {
  if (!draft) return 'too-few-facts'
  if (mode !== 'compose' || previous) return draft
  if (await waitsForMore(signals, read, draft)) return 'waiting'
  const isEmpty =
    !!read.sources &&
    draft.composedBy === 'template' &&
    wordsOf(draft) < MIN_STORED
  return isEmpty ? 'too-few-facts' : draft
}
