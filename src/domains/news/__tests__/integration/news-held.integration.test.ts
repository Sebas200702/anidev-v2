/** Which drafts the automatic run may end, on PostgreSQL. */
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
  repo: (await import('@news/repositories/news-draft')).newsDraftRepository,
  s: await import('./support'),
})

const enabled = !!process.env.RUN_DB_TESTS
describe.skipIf(!enabled)('held drafts on PostgreSQL', () => {
  let m: Awaited<ReturnType<typeof load>>
  const at = new Date('2026-12-01T10:00:00Z')
  const held = {
    status: 'draft' as const,
    composedBy: 'model' as const,
    modelName: 'groq/a',
    language: 'en',
    publishedAt: null,
    approvedAt: null,
    approvedVia: null,
    createdAt: at,
    updatedAt: at,
    doubts: [{ code: 'no-artwork' as const }],
  }
  const draft = async (over = {}) => {
    const id = await m.s.addStory()
    await m.s.addSignal(id, `https://example.test/held-${id}`, facts)
    await m.s.addArticle(id, { ...held, slug: `held-${id}`, ...over })
    return id
  }

  beforeAll(async () => {
    m = await load()
    await m.s.removeRows()
  })
  afterAll(() => m.s.removeRows())

  it('takes the untouched machine drafts and no other', async () => {
    const mine = [
      await draft(),
      await draft({ composedBy: 'template', modelName: null }),
    ]
    const others = [
      await draft({ composedBy: 'person', modelName: null }),
      await draft({ updatedAt: new Date('2026-12-02T10:00:00Z') }),
      await draft({ approvedAt: at, approvedVia: 'person' }),
      await draft({ status: 'discarded' }),
      await draft({
        status: 'published',
        publishedAt: at,
        approvedAt: at,
        approvedVia: 'person',
      }),
    ]

    const ids = await m.repo.heldStoryIds(500)

    expect(ids).toEqual(expect.arrayContaining(mine))
    expect(others.filter((id) => ids.includes(id))).toEqual([])
  })

  it('leaves the one a reader may still judge as it is', async () => {
    const now = new Date()
    const id = await draft({ createdAt: now, updatedAt: now })
    const { facts: detail, shown } = (await m.repo.readStory(id)) ?? {}
    expect(await m.repo.heldStoryIds(500)).toContain(id)
    const mark = { code: 'read-from' as const, detail, shown }
    const due = await draft({
      createdAt: now,
      updatedAt: now,
      doubts: [{ code: 'no-reading' }, mark],
    })
    expect((await m.repo.dueDrafts(due)).length).toBe(1)
    expect(await m.repo.heldStoryIds(500)).not.toContain(due)
  })

  it('tells when the newest source told the story', async () => {
    const id = await draft()
    const { newsAtMs } = (await m.repo.readStory(id)) ?? {}
    expect(Math.abs(Date.now() - Number(newsAtMs))).toBeLessThan(60_000)
  })
})
