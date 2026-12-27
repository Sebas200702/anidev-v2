/** What the composer specs share; each one mocks its own env and writer. */
import { newsArticle } from '@db/schemas/news-article'
import { eq } from 'drizzle-orm'
import { vi } from 'vitest'
import { facts } from './composer-fakes'

const modules = async () => ({
  ...(await import('@db/client')),
  ...(await import('@ai/agents/news-writer/agent')),
  ...(await import('@news/services/composer')),
  ...(await import('@news/repositories/news-draft')),
  s: await import('./support'),
})

/** The modules under test and the rows they work on. */
export const load = async () => {
  const m = await modules()
  const link = (entityId: number, isMain = true) => ({
    storyId: 0,
    entityType: 'anime' as const,
    entityId,
    confidence: 1,
    isMain,
  })
  const story = async (path: string, entityId = m.s.SAFE) => {
    const id = await m.s.addStory([link(entityId)])
    await m.s.addSignal(id, `https://example.test/${path}`, facts)
    return id
  }
  const stored = (storyId: number) =>
    m.db.select().from(newsArticle).where(eq(newsArticle.storyId, storyId))

  const writer = () => vi.mocked(m.writeNewsArticle)
  return { ...m, link, story, stored, writer }
}
