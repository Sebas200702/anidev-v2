/**
 * The actions that call the writer.
 *
 * @module domains/news/services/review/write
 */
import {
  composePending,
  composeStory,
  type ComposeResult,
  type ComposeSkipReason,
  recomposeStory,
} from '@news/services/composer'
import { onVersion } from './load'
import { refuse } from './refuse'
import type { ReviewResult } from './types'

const NEXT = 3

const SKIPPED: Record<ComposeSkipReason, string> = {
  'not-found': 'That story does not exist.',
  busy: 'This story is being written already.',
  exists: 'This story already has an article.',
  'not-replaceable': 'This article cannot be rewritten.',
  'no-facts': 'The sources carry nothing to write from.',
  'too-few-facts': 'Too few facts for an article.',
  'no-model': 'No model answered. The text was kept.',
  changed: 'The draft changed while it was being written. Reload the page.',
}

const toResult = (result: ComposeResult): ReviewResult =>
  result.status === 'stored'
    ? { ok: true, written: 1 }
    : refuse('not-written', { message: SKIPPED[result.reason] })

export const writeActions = {
  writeStory: async (storyId: number): Promise<ReviewResult> =>
    toResult(await composeStory(storyId)),

  async writeNext(): Promise<ReviewResult> {
    const { results, stopped } = await composePending({ limit: NEXT })
    const written = results.filter((r) => r.status === 'stored').length
    const note = stopped === 'quota' ? ' The AI quota ran out.' : ''
    return { ok: true, written, message: `${written} drafts written.${note}` }
  },

  /** Text a person wrote or approved is replaced only when asked to. */
  rewrite: (
    id: number,
    version: string,
    overwrite: boolean
  ): Promise<ReviewResult> =>
    onVersion(id, version, async (article) => {
      if (article.status !== 'draft') return refuse('status')
      const isOwned =
        article.composedBy === 'person' || article.approvedAt !== null
      if (isOwned && !overwrite) return refuse('confirm-overwrite')
      return toResult(
        await recomposeStory(article.storyId, { overwrite: isOwned })
      )
    }),
}
