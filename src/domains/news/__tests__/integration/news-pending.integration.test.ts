/** A story remembered as thin leaves the queue until its facts change. */
import { newsStoryEntity } from '@db/schemas'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { facts } from './composer-fakes'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: process.env.DATABASE_URL,
    REDIS_URL: process.env.REDIS_URL,
  },
}))

const load = async () => ({
  ...(await import('@db/client')),
  ...(await import('@news/repositories/news-draft')),
  s: await import('./support'),
})

const enabled = !!process.env.RUN_DB_TESTS
describe.skipIf(!enabled)('thin stories on PostgreSQL', () => {
  let m: Awaited<ReturnType<typeof load>>

  beforeAll(async () => {
    m = await load()
    await m.s.removeRows()
    await m.s.seedCatalog()
  })
  afterAll(() => m.s.removeRows())

  it('skips it until it gets new facts or links', async () => {
    const repo = m.newsDraftRepository
    const id = await m.s.addStory()
    await m.s.addSignal(id, 'https://example.test/thin-1', facts)
    const mark = (await repo.unwrittenMarks([id])).get(id) as string
    const skipped = [{ id, mark }]

    expect(await repo.pendingStoryIds(100, [])).toContain(id)
    expect(await repo.pendingStoryIds(100, [], skipped)).not.toContain(id)

    await m.s.addSignal(id, 'https://example.test/thin-2', facts)
    expect(await repo.pendingStoryIds(100, [], skipped)).toContain(id)

    const next = (await repo.unwrittenMarks([id])).get(id) as string
    await m.db.insert(newsStoryEntity).values({
      storyId: id,
      entityType: 'anime',
      entityId: m.s.SAFE,
      confidence: 1,
      isMain: true,
    })
    expect(await repo.pendingStoryIds(100, [], [{ id, mark: next }])).toContain(
      id
    )
  })

  it('gives no mark for a story with an article', async () => {
    const id = await m.s.addStory()
    await m.s.addArticle(id, { slug: `thin-${id}` })

    expect((await m.newsDraftRepository.unwrittenMarks([id])).size).toBe(0)
  })
})
