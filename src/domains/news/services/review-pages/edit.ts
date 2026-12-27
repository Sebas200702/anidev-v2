/**
 * One article as the review form shows it.
 *
 * @module domains/news/services/review-pages/edit
 */
import { newsDraftRepository } from '@news/repositories/news-draft'
import {
  newsReviewRepository,
  type ReviewArticle,
} from '@news/repositories/news-review'
import { newsBodySchema } from '@news/schemas'
import { newsArtworkService } from '@news/services/news-artwork'
import { newsSubjectService } from '@news/services/news-subjects'
import { loadMaterial } from '@news/services/composer'
import { selectedLink } from '@news/utils/news-links'
import { templateDraft } from '@news/utils/news-template'
import { editableBlocks, factRows, webUrl } from '@news/utils/review-view'
import { buildStoryInput } from '@news/utils/story-input'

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

/** The plain template of the story, offered as a fallback text. */
const templateOf = async (storyId: number) => {
  const story = await newsDraftRepository.readStory(storyId)
  if (!story) return null
  return templateDraft(buildStoryInput(await loadMaterial(story)))
}

export const loadEditView = async (id: number) => {
  const article = await newsReviewRepository.readArticle(id)
  if (!article) return null
  const body = newsBodySchema.parse(article.body)
  const [signals, { candidates, chosen }, template] = await Promise.all([
    newsReviewRepository.readSignals(article.storyId),
    candidatesOf(article),
    templateOf(article.storyId),
  ])
  const images = await newsArtworkService.options(chosen)
  const art = body.flatMap((b) => (b.type === 'artwork' ? [b] : []))
  const note = body.find((block) => block.type === 'note')
  return {
    article,
    blocks: editableBlocks(body),
    note: note?.text ?? '',
    hasTrailer: body.some((block) => block.type === 'trailer'),
    opening: art.find((b) => b.place === 'opening')?.mediaId ?? null,
    inline: art.filter((b) => b.place === 'inline').map((b) => b.mediaId),
    candidates,
    images,
    facts: factRows(signals),
    sources: signals.map(({ sourceName, title, url }) => ({
      name: sourceName,
      title,
      url: webUrl(url),
    })),
    template: template && {
      title: template.title,
      standfirst: template.standfirst,
      blocks: editableBlocks(template.body),
    },
  }
}

export type EditView = NonNullable<Awaited<ReturnType<typeof loadEditView>>>
