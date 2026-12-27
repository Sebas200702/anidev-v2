/**
 * When the stored draft stays in place of what a call would write.
 *
 * @module domains/news/services/composer/keep
 */
import type {
  ExistingArticle,
  StoryRecord,
} from '@news/repositories/news-draft'
import { hasArticlePage } from '@news/services/source-pages'
import type { Mode } from './blocker'
import { deceasedIn, isOutdated } from './changed'
import type { ReadStory } from './sources'
import type { Written } from './write'

/**
 * A brief takes the place of a draft unless it only lost the article's page:
 * a text told from other facts, or naming somebody who died, goes anyway.
 */
export const mayShorten = (
  story: StoryRecord,
  { built, sources }: ReadStory,
  mode: Mode
): boolean => {
  const { signals, article } = story
  if (!article) return true
  if (mode !== 'compose' || !built.main.isFound) return false
  const isOurs = article.composedBy === 'template' || sources !== null
  const isWrong = isOutdated(story) || deceasedIn(story).length > 0
  return isOurs || isWrong || !hasArticlePage(signals)
}

/**
 * No model answered: the model's text of before is better than the plain one,
 * unless it may say what is false.
 */
export const isKept = (
  story: StoryRecord,
  previous: ExistingArticle | null,
  { draft, isMisdated }: Written,
  mode: Mode
): boolean => {
  if (!previous || previous.composedBy === 'template') return false
  if (draft?.composedBy === 'model' || isMisdated) return false
  return mode !== 'compose' || deceasedIn(story).length === 0
}
