/**
 * @module domains/news/services/review/entry
 */
import { newsReviewRepository } from '@news/repositories/news-review'
import { selectedLink } from '@news/utils/news-links'
import type { NewsContent } from '@news/utils/editor-body'

/** What the picker searches the catalog for. */
const SEARCHED = new Set(['anime', 'manga', 'staff'])

/** Missing or under the parental floor, it has no subject to show. */
const isInCatalog = async (entry: NonNullable<NewsContent['entry']>) => {
  if (!SEARCHED.has(entry.type)) return false
  const { newsSubjectService } = await import('@news/services/news-subjects')
  return !!(await newsSubjectService.get({ ...entry, isMain: true }))
}

/**
 * @returns `null` for an entry that is neither linked by the story nor shown
 * by our catalog; `link` is set only
 * when the choice differs from the stored one.
 */
export const entryChoice = async (
  storyId: number,
  entry: NewsContent['entry']
) => {
  const links = await newsReviewRepository.readLinks(storyId)
  const same = (other: { type: string; id: number }) =>
    other.type === entry?.type && other.id === entry?.id
  if (entry && !links.some(same) && !(await isInCatalog(entry))) return null
  const current = selectedLink(links)
  const isSame = entry ? !!current && same(current) : !current
  return { link: isSame ? undefined : { entry } }
}
