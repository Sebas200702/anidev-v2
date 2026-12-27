/**
 * One article as the review form shows it.
 *
 * @module domains/news/services/review-pages/edit
 */
import {
  newsReviewRepository,
  type ReviewArticle,
} from '@news/repositories/news-review'
import { newsBodySchema } from '@news/schemas'
import { newsArtworkService } from '@news/services/news-artwork'
import { newsSubjectService } from '@news/services/news-subjects'
import { selectedLink } from '@news/utils/news-links'
import { editableBlocks } from '@news/utils/review-view'
import { loadSources } from './card'

const candidatesOf = async (article: ReviewArticle) => {
  const links = await newsReviewRepository.readLinks(article.storyId)
  const chosen = selectedLink(links)
  const found = await Promise.all(
    links.map(async (link) => {
      const subject = await newsSubjectService.get({ ...link, isMain: false })
      if (!subject) return []
      const isSelected = link === chosen
      return [{ ...link, name: subject.name, href: subject.href, isSelected }]
    })
  )
  return { candidates: found.flat(), chosen }
}

export const loadEditView = async (id: number) => {
  const article = await newsReviewRepository.readArticle(id)
  if (!article) return null
  const body = newsBodySchema.parse(article.body)
  const [{ candidates, chosen }, sources] = await Promise.all([
    candidatesOf(article),
    loadSources(article.storyId),
  ])
  const images = await newsArtworkService.options(chosen)
  const art = body.flatMap((b) => (b.type === 'artwork' ? [b] : []))
  return {
    article,
    blocks: editableBlocks(body),
    opening: art.find((b) => b.place === 'opening')?.mediaId ?? null,
    inline: art.filter((b) => b.place === 'inline').map((b) => b.mediaId),
    candidates,
    images,
    ...sources,
  }
}

export type EditView = NonNullable<Awaited<ReturnType<typeof loadEditView>>>
