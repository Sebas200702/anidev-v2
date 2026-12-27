/**
 * Published-only reads and the adult filter against a real Postgres.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', DATABASE_URL: process.env.DATABASE_URL },
}))

const enabled = !!process.env.RUN_DB_TESTS

const load = async () => ({
  ...(await import('@news/repositories/news-article')),
  ...(await import('./support')),
})

const filters = { page: 1, limit: 10, language: 'qr' }

describe.skipIf(!enabled)('news reads on Postgres', () => {
  const made = { old: 0, recent: 0, draft: 0, discarded: 0 }

  beforeAll(async () => {
    const s = await load()
    await s.seedCatalog()
    const link = (entityType: 'anime', entityId: number) => ({
      storyId: 0,
      entityType,
      entityId,
      confidence: 1,
    })
    const types = ['manga', 'character', 'staff', 'producer', 'music'] as const
    const story = await s.addStory([
      { ...link('anime', s.SAFE), isMain: true },
      link('anime', s.ADULT),
      link('anime', s.ADULT + 1),
      ...types.map((entityType) => ({
        ...link('anime', s.SAFE),
        entityType,
      })),
    ])
    await s.addSignal(story, `https://example.test/reads-${s.SAFE}`)
    made.recent = (await s.addArticle(story, { language: 'qr' })).id
    const older = new Date('2026-12-01T00:00:00Z')
    made.old = (
      await s.addArticle(await s.addStory(), {
        language: 'qr',
        publishedAt: older,
      })
    ).id
    for (const status of ['draft', 'discarded'] as const) {
      made[status] = (
        await s.addArticle(await s.addStory(), { language: 'qr', status })
      ).id
    }
  })

  afterAll(async () => (await load()).removeRows())

  it('lists published articles only, newest first', async () => {
    const { newsArticleRepository: repo } = await load()
    const rows = await repo.findPublished(filters)
    expect(rows.map((row) => row.id)).toEqual([made.recent, made.old])
    expect(await repo.countPublished(filters)).toBe(2)
    expect(await repo.findPublished({ ...filters, page: 2 })).toEqual([])
  })

  it('reads drafts and discarded articles as missing', async () => {
    const { newsArticleRepository: repo } = await load()
    expect(await repo.findPublishedById(made.draft)).toBeNull()
    expect(await repo.findPublishedById(made.discarded)).toBeNull()
  })

  it('leaves out adult and unknown entries and keeps the sources', async () => {
    const { newsArticleRepository: repo, SAFE } = await load()
    const article = await repo.findPublishedById(made.recent)
    expect(article?.publishedAt).toBe('2026-12-20T10:00:00.000Z')
    expect(article?.entities.map((e) => [e.type, e.id])).toEqual(
      ['anime', 'character', 'manga', 'music', 'producer', 'staff'].map(
        (type) => [type, SAFE]
      )
    )
    expect(article?.sources).toEqual([
      { name: 'Anime Corner', url: `https://example.test/reads-${SAFE}` },
    ])
  })

  it('filters by type and by entity, never by an adult one', async () => {
    const { newsArticleRepository: repo, SAFE, ADULT } = await load()
    const by = (entityId: number) =>
      repo.findPublished({ ...filters, entityType: 'anime', entityId })
    expect((await by(SAFE)).map((row) => row.id)).toEqual([made.recent])
    expect((await by(SAFE))[0]?.mainEntity).toMatchObject({ id: SAFE })
    expect(await by(ADULT)).toEqual([])
    expect(await repo.findPublished({ ...filters, type: 'cast' })).toEqual([])
  })
})
