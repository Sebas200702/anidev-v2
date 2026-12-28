/**
 * What an article may not repeat, as far as its writer was given it.
 *
 * @module domains/news/services/composer/page-texts
 */
import { PREMISE } from '@news/utils/story-input/premise'
import type { PageDraft, StorySources } from './sources'

/** Neither a page nor our synopsis, as far as the writer was given it. */
export const sourcesOf = (
  { catalog }: PageDraft,
  { pages }: StorySources
): string[] => [
  ...pages.flatMap(({ paragraphs }) => paragraphs),
  ...catalog.flatMap(({ text }) =>
    text.startsWith(PREMISE) ? [text.slice(text.indexOf(': ') + 2)] : []
  ),
]
