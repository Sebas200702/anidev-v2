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

describe('keyset sources', () => {
  beforeEach(() => vi.clearAllMocks())

  it('reads the boundaries and the tail flag in one query', async () => {
    execute.mockResolvedValue({
      rows: [{ boundaries: [10, 20], has_tail: true }],
    })
    expect(await repo.manga.layout(10)).toEqual({
      boundaries: [10, 20],
      hasTail: true,
    })
    const { sql, params } = lastQuery()
    expect(sql).toMatch(/with recursive/i)
    expect(params).toContain(9)
  })

  it('treats a layout without boundaries as empty', async () => {
    execute.mockResolvedValue({
      rows: [{ boundaries: null, has_tail: false }],
    })
    expect(await repo.character.layout(10)).toEqual({
      boundaries: [],
      hasTail: false,
    })
  })

  it('pages by id range, never by OFFSET', async () => {
    execute.mockResolvedValue({ rows: [{ id: 11, name: 'x' }] })
    expect(await repo.manga.after(10, 5)).toEqual([{ id: 11, name: 'x' }])
    const { sql, params } = lastQuery()
    expect(sql).toMatch(/"?mal_id"? > \$/)
    expect(sql).not.toMatch(/offset/i)
    expect(params).toEqual(expect.arrayContaining([10, 5]))
  })

  it('bounds a page above by its closing id', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.manga.after(10, 5, 20)
    const { sql, params } = lastQuery()
    expect(sql).toMatch(/"?mal_id"? <= \$/)
    expect(params).toEqual(expect.arrayContaining([10, 20, 5]))
  })

  it('orders the aggregated boundaries', async () => {
    execute.mockResolvedValue({ rows: [{ boundaries: [], has_tail: false }] })
    await repo.manga.layout(10)
    expect(lastQuery().sql).toMatch(/array_agg\(b\.id order by b\.id\)/i)
  })

  it('starts the first page without a lower bound', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.music.after(null, 5)
    expect(lastQuery().sql).not.toMatch(/ > \$/)
  })

  it('floors manga on the stored adult flag', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.manga.after(null, 10)
    expect(lastQuery().sql).toMatch(/not .*is_adult/i)
  })

  it('floors music on the stored is_safe flag', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.music.after(null, 10)
    expect(lastQuery().sql).toMatch(/is_safe/)
  })

  it('floors characters on the stored flag and the provisional name', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.character.after(null, 10)
    const { sql, params } = lastQuery()
    expect(sql).toMatch(/is_safe/)
    expect(sql).toMatch(/not like/i)
    expect(sql).not.toMatch(/anime_character/)
    expect(params).toContain('Personaje %')
  })

  it('has no staff source', () => {
    expect(repo).not.toHaveProperty('staff')
  })

  it('wraps database failures in InfraError', async () => {
    execute.mockRejectedValue(new Error('boom'))
    await expect(repo.character.layout(10)).rejects.toBeInstanceOf(InfraError)
    await expect(repo.character.after(null, 10)).rejects.toBeInstanceOf(
      InfraError
    )
  })
})

describe('list sources', () => {
  beforeEach(() => vi.clearAllMocks())

  it('reads the whole ordered list in one query', async () => {
    execute.mockResolvedValue({ rows: [{ id: 1, name: 'a' }] })
    expect(await repo.studio.all()).toEqual([{ id: 1, name: 'a' }])
    expect(execute).toHaveBeenCalledTimes(1)
    expect(lastQuery().sql).not.toMatch(/offset/i)
  })

  it('only lists studios with a visible studio credit', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.studio.all()
    expect(lastQuery().sql).toMatch(/anime_producer/)
  })

  it('only lists magazines with a visible serialized manga', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.magazine.all()
    expect(lastQuery().sql).toMatch(/manga_producer/)
  })

  it('only lists artists with a visible theme', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.artist.all()
    expect(lastQuery().sql).toMatch(/music_artist/)
    expect(lastQuery().sql).toMatch(/is_safe/)
  })

  it('wraps database failures in InfraError', async () => {
    execute.mockRejectedValue(new Error('boom'))
    await expect(repo.artist.all()).rejects.toBeInstanceOf(InfraError)
  })
})
