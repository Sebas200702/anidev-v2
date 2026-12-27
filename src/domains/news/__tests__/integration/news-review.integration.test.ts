/**
 * The editor's writes on PostgreSQL: versions, stamps, slug freeze, queue.
 */
import { db } from '@db/client'
import { newsArticle } from '@db/schemas'
import { newsDraftRepository } from '@news/repositories/news-draft'
import { newsReviewRepository as review } from '@news/repositories/news-review'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { draft, read, values } from './review-support'
import { addSignal, addStory, removeRows, seedCatalog } from './support'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', DATABASE_URL: process.env.DATABASE_URL },
}))

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('news-review', () => {
  beforeAll(async () => {
    await removeRows()
    await seedCatalog()
  })
  afterAll(removeRows)

  it('writes once per version and stamps only a publish', async () => {
    const { id } = await draft([], 'versions')
    const { updatedAt: version } = await read(id)
    const saved = await review.write({ id, version, values })
    expect(saved).toEqual({ id, slug: 'versions' })
    expect(await review.write({ id, version, values })).toBeNull()
    expect((await read(id)).status).toBe('draft')
    expect((await read(id)).approvedAt).toBeNull()

    await review.write({
      id,
      version: (await read(id)).updatedAt,
      values,
      publish: { approvedBy: null as unknown as string },
    })
    const published = await read(id)
    expect(published.status).toBe('published')
    expect(published.publishedAt).not.toBeNull()
    expect(published.approvedAt).not.toBeNull()

    await review.transition(id, published.updatedAt, 'published', 'draft')
    await review.write({
      id,
      version: (await read(id)).updatedAt,
      values,
      publish: { approvedBy: null as unknown as string },
    })
    expect((await read(id)).publishedAt).toBe(published.publishedAt)
  })

  it('moves a status only from the one named', async () => {
    const { id } = await draft([], 'status')
    const { updatedAt } = await read(id)
    expect(
      await review.transition(id, updatedAt, 'published', 'draft')
    ).toBeNull()
    expect(
      await review.transition(id, updatedAt, 'draft', 'discarded')
    ).toEqual({ id, slug: 'status' })
  })

  it('rewrites an edited draft only when told, and keeps a slug once public', async () => {
    const { storyId, id } = await draft([], 'frozen')
    await db
      .update(newsArticle)
      .set({
        composedBy: 'person',
        publishedAt: new Date(),
        body: [
          { type: 'paragraph', text: 'Old' },
          { type: 'note', text: 'Mine' },
        ],
      })
      .where(eq(newsArticle.id, id))
    const story = await newsDraftRepository.readStory(storyId)
    if (!story?.article) throw new Error('missing')
    const written = {
      ...values,
      title: 'Another title',
      composedBy: 'template' as const,
      modelName: null,
    }
    const replace = (overwrite: boolean) =>
      newsDraftRepository.replaceDraft(
        storyId,
        story.article as NonNullable<typeof story.article>,
        written,
        overwrite
      )
    expect(await replace(false)).toBeNull()
    expect(await replace(true)).toEqual({ id, slug: 'frozen' })
    expect((await read(id)).body).toEqual([
      ...values.body,
      { type: 'note', text: 'Mine' },
    ])
  })

  it('lists the queue with sources and warnings', async () => {
    const waiting = await addStory()
    await addSignal(waiting, 'https://example.com/waiting')
    const stories = await review.listWaiting(50)
    expect(stories.find((s) => s.id === waiting)).toMatchObject({
      headline: 'Source title',
      sources: ['Anime Corner'],
    })
    const drafts = await review.listArticles('draft', 50)
    expect(drafts[0]).toMatchObject({ warnings: 0 })
  })
})
