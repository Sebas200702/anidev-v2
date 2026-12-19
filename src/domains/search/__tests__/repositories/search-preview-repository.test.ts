/**
 * Tests for {@link searchPreviewRepository} and its SQL.
 *
 * @module domains/search/__tests__/repositories/search-preview-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SQL } from 'drizzle-orm'
import { InfraError } from '@shared/errors/app-error'

const { execute } = await vi.hoisted(async () =>
  (
    await import('@search/__tests__/fixtures/execute-db-mocks')
  ).createExecuteHarness()
)
vi.mock('@db/client', () => ({ db: { execute } }))
vi.mock('@config/env', async () =>
  (await import('@search/__tests__/fixtures/execute-db-mocks')).sqlTestEnvMock()
)
vi.mock('@music/repositories/safe-music', async () =>
  (
    await import('@search/__tests__/fixtures/execute-db-mocks')
  ).safeMusicFloorMock()
)

const { searchPreviewRepository: repo } = await import(
  '@search/repositories/search-preview'
)
const { PgDialect } = await import('drizzle-orm/pg-core')

const lastQuery = () =>
  new PgDialect().sqlToQuery(execute.mock.calls.at(-1)?.[0] as SQL)

describe('searchPreviewRepository', () => {
  beforeEach(() => execute.mockReset())

  it.each([
    ['anime', 'anime_genre', 'NOT a.is_adult'],
    ['manga', 'manga_staff', 'NOT m.is_adult'],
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

  it('applies the parental floor to the character preview', async () => {
    execute.mockResolvedValueOnce({ rows: [] })

    await repo.getPreviewRow('characters', 1)

    const { sql } = lastQuery()
    expect(sql).toContain('FROM manga_character mc')
    expect(sql).toContain('NOT EXISTS')
  })

  it('returns undefined when the record is missing or filtered', async () => {
    execute.mockResolvedValueOnce({ rows: [] })

    await expect(repo.getPreviewRow('anime', 1)).resolves.toBeUndefined()
  })

  it('keeps adult anime out of the strips and the music floor', async () => {
    execute.mockResolvedValue({ rows: [] })

    await repo.getPreviewRow('characters', 1)
    expect(lastQuery().sql).toContain('NOT a.is_adult')
    await repo.getPreviewRow('music', 1)
    expect(lastQuery().sql).toContain('safe_music_floor')
  })

  it('lists only playable songs in the artist strips', async () => {
    execute.mockResolvedValue({ rows: [] })

    await repo.getPreviewRow('artists', 1)
    expect(lastQuery().sql).toContain('FROM music_version')
    await repo.getPreviewRow('music', 1)
    expect(lastQuery().sql).toContain('FROM music_version')
  })

  it('wraps database failures in an InfraError', async () => {
    execute.mockRejectedValueOnce(new Error('boom'))

    await expect(repo.getPreviewRow('staff', 1)).rejects.toBeInstanceOf(
      InfraError
    )
  })
})
