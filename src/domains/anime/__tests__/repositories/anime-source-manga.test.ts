/**
 * Tests for {@link animeSourceMangaRepository}.
 *
 * @module domains/anime/__tests__/repositories/anime-source-manga
 */
import { PgDialect } from 'drizzle-orm/pg-core'
import type { SQL } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    SENTRY_DSN: undefined,
    LOG_LEVEL: 'silent',
  },
}))

vi.mock('@sentry/node', () => ({ captureException: vi.fn() }))

const execute = vi.fn()
vi.mock('@db/client', () => ({ db: { execute } }))

const { animeSourceMangaRepository } = await import(
  '@anime/repositories/anime-source-manga'
)

const rendered = () =>
  new PgDialect().sqlToQuery(execute.mock.calls[0][0] as SQL)

beforeEach(() => vi.clearAllMocks())

describe('animeSourceMangaRepository.findSourceManga', () => {
  it('returns the first manga with its title', async () => {
    execute.mockResolvedValue({ rows: [{ malId: 44, title: 'Berserk' }] })
    expect(await animeSourceMangaRepository.findSourceManga(1)).toEqual({
      malId: 44,
      title: 'Berserk',
    })
  })

  it('returns null when nothing matches', async () => {
    execute.mockResolvedValue({ rows: [] })
    expect(await animeSourceMangaRepository.findSourceManga(1)).toBeNull()
  })

  it('looks up each title through its own index-friendly equality', async () => {
    execute.mockResolvedValue({ rows: [] })
    await animeSourceMangaRepository.findSourceManga(7)
    const { sql, params } = rendered()
    expect(sql).toContain('lower(m.title) = lower(a.title)')
    expect(sql).toContain('lower(m.title_english) = lower(a.title_english)')
    expect(sql).not.toMatch(/\bOR\b/)
    expect(sql).toContain("source ILIKE '%manga%'")
    expect(sql).toContain('m.members DESC NULLS LAST, m.mal_id')
    expect(sql).toContain('(NOT m.is_adult)')
    expect(sql).toContain('SELECT m.mal_id, m.title, m.members')
    expect(sql).not.toContain('manga_genre')
    expect(params).toContain(7)
  })

  it("skips empty titles so '' never matches the empty-title manga", async () => {
    execute.mockResolvedValue({ rows: [] })
    await animeSourceMangaRepository.findSourceManga(7)
    const { sql } = rendered()
    expect(sql).toContain("a.title <> ''")
    expect(sql).toContain("a.title_english <> ''")
  })

  it('wraps failures in an InfraError', async () => {
    execute.mockImplementation(() => {
      throw new Error('boom')
    })
    const error = await animeSourceMangaRepository
      .findSourceManga(1)
      .catch((e: unknown) => e)
    expect(error).toBeInstanceOf(InfraError)
  })
})
