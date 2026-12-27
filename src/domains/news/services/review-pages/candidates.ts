/**
 * The catalog entries an article may link, with the card each would show.
 *
 * @module domains/news/services/review-pages/candidates
 */
import type { ReviewLink } from '@news/repositories/news-review'
import { newsSubjectService } from '@news/services/news-subjects'
import { LINK_MIN_CONFIDENCE, selectedLink } from '@news/utils/news-links'

export const loadCandidates = async (links: ReviewLink[]) => {
  const chosen = selectedLink(links)
  const found = await Promise.all(
    links.map(async (link) => {
      const card = await newsSubjectService.getCard({ ...link, isMain: false })
      if (!card) return []
      return [
        {
          type: link.type,
          id: link.id,
          card,
          match: Math.round(link.confidence * 100),
          isDoubtful: link.confidence < LINK_MIN_CONFIDENCE - 1e-6,
          isSelected: link === chosen,
        },
      ]
    })
  )
  return found.flat()
}
