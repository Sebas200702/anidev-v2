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

export const isUntouched = (article: ExistingArticle) =>
  isMachineDraft(article) && !article.isTouched

export type Mode = 'compose' | 'recompose' | 'overwrite'

/** Why this call may not write; `null` when it may. */
export const blocker = (
  article: ExistingArticle | null,
  mode: Mode,
  /** The facts are not the ones the draft was written from. */
  hasNewFacts = false
): ComposeSkipReason | null => {
  if (mode === 'compose') {
    const isOpen =
      !article ||
      (isUntouched(article) && (!!article.isPlaceholder || hasNewFacts))
    return isOpen ? null : 'exists'
  }
  if (!article) return 'not-found'
  const mayReplace =
    mode === 'overwrite' ? article.status === 'draft' : isMachineDraft(article)
  return mayReplace ? null : 'not-replaceable'
}
