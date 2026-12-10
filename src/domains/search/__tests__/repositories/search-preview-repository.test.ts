/**
 * Tests for {@link searchPreviewRepository} and its SQL.
 *
 * @module domains/search/__tests__/repositories/search-preview-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import type { SQL } from 'drizzle-orm'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
}))

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('@db/client', () => ({ db: { execute } }))
vi.mock('@music/repositories/safe-music', async () => {
  const { sql } = await import('drizzle-orm')
  return { safeMusicFilter: () => sql`safe_music_floor` }
})

const { searchPreviewRepository: repo } = await import(
  '@search/repositories/search-preview'
)
const { PgDialect } = await import('drizzle-orm/pg-core')

const lastQuery = () =>
  new PgDialect().sqlToQuery(execute.mock.calls.at(-1)?.[0] as SQL)

describe('searchPreviewRepository', () => {
  beforeEach(() => execute.mockReset())

  it.each([
    ['anime', 'anime_genre', 'rating NOT IN'],
    ['manga', 'manga_staff', 'mg.manga_id = m.mal_id'],
    ['music', 'music_stream', 'anime_music'],
    ['characters', 'character_voice_actor', 'anime_character'],
    ['artists', 'music_artist', '"opCount"'],
    ['staff', 'staff_alternative_name', 'character_voice_actor'],
    ['studios', 'anime_producer', 'p.about'],
    ['magazines', 'manga_producer', 'FILTER'],
  ] as const)('reads one %s preview in a single query', async (type, a, b) => {
    const row = { marker: type }
    execute.mockResolvedValueOnce({ rows: [row] })

    await expect(repo.getPreviewRow(type, 52991)).resolves.toEqual(row)

    expect(execute).toHaveBeenCalledTimes(1)
    const { sql, params } = lastQuery()
    expect(sql).toContain(a)
    expect(sql).toContain(b)
    expect(params).toContain(52991)
  })

  it('returns undefined when the record is missing or filtered', async () => {
    execute.mockResolvedValueOnce({ rows: [] })

    await expect(repo.getPreviewRow('anime', 1)).resolves.toBeUndefined()
  })

  it('keeps adult anime out of the strips and the music floor', async () => {
    execute.mockResolvedValue({ rows: [] })

    await repo.getPreviewRow('characters', 1)
    expect(lastQuery().params).toContain('Rx - Hentai')
    await repo.getPreviewRow('music', 1)
    expect(lastQuery().sql).toContain('safe_music_floor')
  })

  it('wraps database failures in an InfraError', async () => {
    execute.mockRejectedValueOnce(new Error('boom'))

    await expect(repo.getPreviewRow('staff', 1)).rejects.toBeInstanceOf(
      InfraError
    )
  })
})
