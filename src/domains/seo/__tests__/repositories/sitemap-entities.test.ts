import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PgDialect } from 'drizzle-orm/pg-core'
import { InfraError } from '@shared/errors/app-error'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('@db/client', () => ({ db: { execute } }))

const { sitemapEntitiesRepository: repo } = await import(
  '@seo/repositories/sitemap-entities'
)

const dialect = new PgDialect()
const lastQuery = () => dialect.sqlToQuery(execute.mock.calls.at(-1)?.[0])

describe('sitemapEntitiesRepository', () => {
  beforeEach(() => vi.clearAllMocks())

  it('counts rows', async () => {
    execute.mockResolvedValue({ rows: [{ value: 7 }] })
    expect(await repo.manga.count()).toBe(7)
  })

  it('floors manga on the stored adult flag', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.manga.page(0, 10)
    expect(lastQuery().sql).toMatch(/not .*is_adult/i)
  })

  it('floors music on the stored is_safe flag', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.music.page(0, 10)
    expect(lastQuery().sql).toMatch(/is_safe/)
  })

  it('floors characters (provisional names and all-adult appearances)', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.character.page(0, 10)
    const { sql, params } = lastQuery()
    expect(sql).toMatch(/not like/i)
    expect(sql).toMatch(/anime_character/)
    expect(params).toContain(10)
  })

  it('only lists studios with a visible studio credit', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.studio.page(0, 10)
    expect(lastQuery().sql).toMatch(/anime_producer/)
  })

  it('only lists magazines with a visible serialized manga', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.magazine.page(0, 10)
    expect(lastQuery().sql).toMatch(/manga_producer/)
  })

  it('only lists artists with a visible theme', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.artist.page(0, 10)
    expect(lastQuery().sql).toMatch(/music_artist/)
    expect(lastQuery().sql).toMatch(/is_safe/)
  })

  it('wraps database failures in InfraError', async () => {
    execute.mockRejectedValue(new Error('boom'))
    await expect(repo.staff.count()).rejects.toBeInstanceOf(InfraError)
  })
})
