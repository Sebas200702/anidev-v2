/**
 * @module domains/news/services/review/entry
 */
import { newsReviewRepository } from '@news/repositories/news-review'
import { selectedLink } from '@news/utils/news-links'
import type { NewsContent } from '@news/utils/editor-body'

/**
 * @returns `null` for an entry the story does not offer; `link` is set only
 * when the choice differs from the stored one.
 */
export const entryChoice = async (
  storyId: number,
  entry: NewsContent['entry']
) => {
  const links = await newsReviewRepository.readLinks(storyId)
  const same = (other: { type: string; id: number }) =>
    other.type === entry?.type && other.id === entry?.id
  if (entry && !links.some(same)) return null
  const current = selectedLink(links)
  const isSame = entry ? !!current && same(current) : !current
  return { link: isSame ? undefined : { entry } }
}
