/**
 * Which articles a call may write.
 *
 * @module domains/news/services/composer/blocker
 */
import type { ExistingArticle } from '@news/repositories/news-draft'
import type { ComposeSkipReason } from './types'

const isMachineDraft = (article: ExistingArticle) =>
  article.status === 'draft' &&
  article.composedBy !== 'person' &&
  article.approvedAt === null

export type Mode = 'compose' | 'recompose' | 'overwrite'

/** Why this call may not write; `null` when it may. */
export const blocker = (
  article: ExistingArticle | null,
  mode: Mode
): ComposeSkipReason | null => {
  // What is stored is a person's to change: no automatic run writes over it.
  if (mode === 'compose') return article ? 'exists' : null
  if (!article) return 'not-found'
  const mayReplace =
    mode === 'overwrite' ? article.status === 'draft' : isMachineDraft(article)
  return mayReplace ? null : 'not-replaceable'
}
