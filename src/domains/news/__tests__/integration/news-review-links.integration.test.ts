/**
 * Entry links: what the editor picks and what the public then reads.
 */
import { db } from '@db/client'
import { newsStoryEntity } from '@db/schemas'
import { newsArticleRepository } from '@news/repositories/news-article'
import { newsReviewRepository as review } from '@news/repositories/news-review'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { draft, link, read, values } from './review-support'
import { ADULT, removeRows, SAFE, seedCatalog } from './support'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', DATABASE_URL: process.env.DATABASE_URL },
}))

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('news-review-links', () => {
  beforeAll(async () => {
    await removeRows()
    await seedCatalog()
  })
  afterAll(removeRows)

  it('shows a doubtful link only after the editor picks it', async () => {
    const { storyId, id } = await draft(
      [link('anime', 0.75), link('manga', 0.9)],
      'links'
    )
    const publish = { approvedBy: null as unknown as string }
    const write = async (
      entry: { type: 'anime' | 'manga'; id: number } | null
    ) =>
      review.write({
        id,
        version: (await read(id)).updatedAt,
        values,
        link: { entry },
        publish,
      })
    const shown = async () =>
      (await newsArticleRepository.findPublishedById(id))?.entities.map(
        (e) => e.type
      )
    await review.write({
      id,
      version: (await read(id)).updatedAt,
      values,
      publish,
    })
    expect(await shown()).toEqual(['manga'])
    await write({ type: 'anime', id: SAFE })
    expect((await shown())?.[0]).toBe('anime')
    await write(null)
    expect(await shown()).toEqual([])
    expect(await review.readLinks(storyId)).toHaveLength(2)
  })

  it('finds a confident or main adult link, not a doubtful one', async () => {
    const adult = await draft([link('anime', 1, ADULT)], 'adult')
    const doubtful = await draft([link('anime', 0.75, ADULT)], 'doubt')
    expect(await review.hasAdultLink(adult.storyId)).toBe(true)
    expect(await review.hasAdultLink(doubtful.storyId)).toBe(false)
    expect(await review.readLinks(adult.storyId)).toEqual([])
    await db
      .update(newsStoryEntity)
      .set({ isMain: true })
      .where(eq(newsStoryEntity.storyId, doubtful.storyId))
    expect(await review.hasAdultLink(doubtful.storyId)).toBe(true)
  })
})
