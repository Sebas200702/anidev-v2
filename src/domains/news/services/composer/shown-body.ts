/**
 * The body of a stored draft with the images its entry still has.
 *
 * @module domains/news/services/composer/shown-body
 */
import type { DueDraft, StoryRecord } from '@news/repositories/news-draft'
import { newsArtworkService } from '@news/services/news-artwork'
import { isUsableLink } from '@news/utils/news-links'

/** Without the images, when one of them is not of today's main entry. */
export const shownBody = async (
  { links }: StoryRecord,
  { draft }: DueDraft
) => {
  const main = links.find((link) => link.isMain && isUsableLink(link))
  const images = main ? await newsArtworkService.options(main) : []
  const ids = new Set(images.map(({ id }) => id))
  const isStale = draft.body.some(
    (block) => block.type === 'artwork' && !ids.has(block.mediaId)
  )
  return isStale
    ? draft.body.filter(({ type }) => type !== 'artwork')
    : draft.body
}
