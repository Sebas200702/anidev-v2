/** Fixtures of the review SQL specs. */
import { newsReviewRepository as review } from '@news/repositories/news-review'
import { addArticle, addSignal, addStory, SAFE } from './support'

export const link = (
  entityType: 'anime' | 'manga',
  confidence: number,
  id = SAFE
) => ({
  storyId: 0,
  entityType,
  entityId: id,
  confidence,
  isMain: false,
})

export const read = async (id: number) => {
  const found = await review.readArticle(id)
  if (!found) throw new Error('missing')
  return found
}

export const values = {
  title: 'Edited',
  standfirst: 'Standfirst',
  body: [{ type: 'paragraph' as const, text: 'Text' }],
  checkFlags: [],
  doubts: [],
  composedBy: 'person' as const,
}

export const draft = async (links: ReturnType<typeof link>[], slug: string) => {
  const storyId = await addStory(links)
  await addSignal(storyId, `https://example.com/${slug}`)
  const article = await addArticle(storyId, {
    slug,
    status: 'draft',
    publishedAt: null,
    approvedAt: null,
    language: 'en',
    composedBy: 'template',
  })
  return { storyId, id: article.id }
}

/** What a publish sends for the story as it is now. */
export const publishing = async (id: number) => ({
  approvedBy: null as unknown as string,
  shown: await review.readShown((await read(id)).storyId),
})
