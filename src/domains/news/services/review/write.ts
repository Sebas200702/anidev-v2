/**
 * The action that calls the writer.
 *
 * @module domains/news/services/review/write
 */
import {
  type ComposeResult,
  type ComposeSkipReason,
  recomposeStory,
} from '@news/services/composer'
import { onVersion } from './load'
import { refuse } from './refuse'
import type { ReviewResult } from './types'

const SKIPPED: Record<ComposeSkipReason, string> = {
  'not-found': 'That story does not exist.',
  busy: 'This story is being written already.',
  exists: 'This story already has an article.',
  'not-replaceable': 'This article cannot be rewritten.',
  'no-facts': 'The sources carry nothing to write from.',
  'too-few-facts': 'Too few facts for an article.',
  waiting: 'Its source pages are read again later.',
  'no-model': 'No model answered. The text was kept.',
  changed: 'The draft changed while it was being written. Reload the page.',
}

const toResult = (result: ComposeResult): ReviewResult => {
  if (result.status === 'stored') {
    const isPlain = result.composedBy === 'template'
    return { ok: true, written: 1, ...(isPlain && { isPlain }) }
  }
  const reason = result.reason === 'changed' ? 'stale' : 'not-written'
  return refuse(reason, { message: SKIPPED[result.reason] })
}

export const writeActions = {
  /** Text a person wrote or approved is replaced only when asked to. */
  rewrite: (
    id: number,
    version: string,
    overwrite: boolean,
    editorId?: string
  ): Promise<ReviewResult> =>
    onVersion(id, version, async (article) => {
      if (article.status !== 'draft') return refuse('status')
      const isOwned =
        article.composedBy === 'person' || article.approvedAt !== null
      if (isOwned && !overwrite) return refuse('confirm-overwrite')
      return toResult(
        await recomposeStory(article.storyId, {
          overwrite: isOwned,
          version,
          editorId,
        })
      )
    }),
}
