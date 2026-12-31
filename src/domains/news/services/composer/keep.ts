/**
 * When the stored draft stays in place of what a rewrite would leave.
 *
 * @module domains/news/services/composer/keep
 */
import type { ExistingArticle } from '@news/repositories/news-draft'
import type { Written } from './write'

/** No model answered: the model's text of before is better than the plain one. */
export const isKept = (
  previous: ExistingArticle | null,
  { draft, isMisdated }: Written
): boolean =>
  !!previous &&
  previous.composedBy !== 'template' &&
  draft?.composedBy !== 'model' &&
  !isMisdated
