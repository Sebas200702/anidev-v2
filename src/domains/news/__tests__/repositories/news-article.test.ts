import { PgDialect } from 'drizzle-orm/pg-core'
import type { SQL } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { newsArticleRepository } from '@news/repositories/news-article'

const execute = vi.hoisted(() => vi.fn())
vi.mock('@db/client', () => ({ db: { execute } }))

const sent = () => new PgDialect().sqlToQuery(execute.mock.calls[0]?.[0] as SQL)
const filters = { page: 2, limit: 10, language: 'es' }

beforeEach(() => {
  execute.mockReset().mockResolvedValue({ rows: [] })
})

describe('newsArticleRepository', () => {
  it('lists published articles newest first, one page at a time', async () => {
    await newsArticleRepository.findPublished(filters)
    const { sql, params } = sent()
    expect(sql).toContain("a.status = 'published'")
    expect(sql).toContain(
      'ORDER BY a.published_at DESC NULLS LAST, a.id DESC NULLS LAST'
    )
    expect(params).toEqual(expect.arrayContaining(['es', 10, 10]))
  })

  it('counts with the same filters', async () => {
    execute.mockResolvedValue({ rows: [{ total: 3 }] })
    const total = await newsArticleRepository.countPublished({
      ...filters,
      type: 'trailer',
    })
    expect(total).toBe(3)
    expect(sent().sql).toContain("a.status = 'published'")
    expect(sent().params).toContain('trailer')
  })

  it('filters by entity through visible links only', async () => {
    await newsArticleRepository.findPublished({
      ...filters,
      entityType: 'anime',
      entityId: 5,
    })
    const { sql, params } = sent()
    expect(sql).toContain('NOT e.is_adult')
    expect(params).toEqual(expect.arrayContaining(['anime', 5]))
  })

  it('reads a published detail with safe links and sources', async () => {
    expect(await newsArticleRepository.findPublishedById(7)).toBeNull()
    const { sql } = sent()
    expect(sql).toContain("a.status = 'published'")
    expect(sql).toContain('NOT e.is_adult')
    expect(sql).toContain('e.is_safe')
    expect(sql).toContain('news_signal')
  })

  it('wraps database failures', async () => {
    execute.mockRejectedValue(new Error('down'))
    await expect(
      newsArticleRepository.findPublishedById(7)
    ).rejects.toMatchObject({ code: 'DB_ERROR' })
  })
})
