/**
 * A publish covers only the sources and links the editor was shown.
 */
import { db } from '@db/client'
import { newsStoryEntity } from '@db/schemas'
import { newsReviewRepository as review } from '@news/repositories/news-review'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { draft, link, publishing, read, values } from './review-support'
import { addSignal, removeRows, SAFE, seedCatalog } from './support'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', DATABASE_URL: process.env.DATABASE_URL },
}))

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('publish against what was shown', () => {
  beforeAll(async () => {
    await removeRows()
    await seedCatalog()
  })
  afterAll(removeRows)

  it.each([
    [
      'a new source',
      (storyId: number) =>
        addSignal(storyId, `https://example.com/late-${storyId}`),
    ],
    [
      'a changed link',
      (storyId: number) =>
        db
          .update(newsStoryEntity)
          .set({ confidence: 1 })
          .where(eq(newsStoryEntity.storyId, storyId)),
    ],
  ])('is refused after %s, and writes nothing', async (name, change) => {
    const { storyId, id } = await draft(
      [link('anime', 0.75, SAFE)],
      name.replaceAll(' ', '-')
    )
    const publish = await publishing(id)
    const { updatedAt: version } = await read(id)
    await change(storyId)

    expect(await review.write({ id, version, values, publish })).toBe('changed')
    expect((await read(id)).status).toBe('draft')
    expect(
      await review.write({
        id,
        version,
        values,
        publish: await publishing(id),
      })
    ).toMatchObject({ id })
  })
})
