/**
 * Unit tests for the guest-progress upserts: the newer `updatedAt` wins inside
 * the conflict clause, never by a read-then-write. `db` is stubbed and the
 * emitted SQL is rendered.
 *
 * @module domains/user/__tests__/repositories/import-local-repository
 */
import { PgDialect } from 'drizzle-orm/pg-core'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { chainRecording } from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const dbMock = vi.hoisted(() => ({ insert: vi.fn(), select: vi.fn() }))
vi.mock('@db/client', () => ({ db: dbMock }))

const { importLocalRepository } = await import(
  '@user/repositories/import-local'
)

const dialect = new PgDialect()
const render = (chunk: unknown) =>
  dialect.sqlToQuery(chunk as Parameters<PgDialect['sqlToQuery']>[0])

beforeEach(() => vi.resetAllMocks())

describe('upsertEpisodes', () => {
  it('upserts in one statement and only overwrites an older row', async () => {
    const { chain, calls } = chainRecording([
      { episodeId: 31 },
      { episodeId: 32 },
    ])
    dbMock.insert.mockReturnValue(chain)
    const updatedAt = new Date('2024-05-01T00:00:00Z')

    const written = await importLocalRepository.upsertEpisodes('u1', [
      {
        animeId: 1,
        episodeId: 31,
        episodeNumber: 3,
        progressSeconds: 10,
        durationSeconds: null,
        completed: false,
        updatedAt,
      },
      {
        animeId: 1,
        episodeId: 32,
        episodeNumber: 4,
        progressSeconds: 20,
        durationSeconds: 1400,
        completed: false,
        updatedAt,
      },
    ])

    expect(written).toBe(2)
    expect(dbMock.insert).toHaveBeenCalledTimes(1)
    const values = calls.values[0] as Array<Record<string, unknown>>
    expect(values).toHaveLength(2)
    expect(values[0]).toMatchObject({
      userId: 'u1',
      episodeId: 31,
      updatedAt,
      watchedAt: updatedAt,
    })
    const conflict = calls.onConflictDoUpdate[0] as {
      setWhere: unknown
      set: Record<string, unknown>
    }
    const where = render(conflict.setWhere).sql
    expect(where).toContain('"watch_progress"."updated_at" <')
    expect(where).toContain('excluded')
    expect(Object.keys(conflict.set)).toEqual(
      expect.arrayContaining(['progressSeconds', 'updatedAt', 'completed'])
    )
  })

  it('does not hit the database for an empty batch', async () => {
    expect(await importLocalRepository.upsertEpisodes('u1', [])).toBe(0)
    expect(dbMock.insert).not.toHaveBeenCalled()
  })
})

describe('upsertManga', () => {
  it('only overwrites an older position', async () => {
    const { chain, calls } = chainRecording([{ mangaId: 13 }])
    dbMock.insert.mockReturnValue(chain)

    const written = await importLocalRepository.upsertManga('u1', [
      {
        mangaId: 13,
        source: 'mangadex',
        chapterId: '1234',
        chapterNumber: 12.5,
        page: 3,
        pageCount: 20,
        updatedAt: new Date('2024-05-01T00:00:00Z'),
      },
    ])

    expect(written).toBe(1)
    const conflict = calls.onConflictDoUpdate[0] as { setWhere: unknown }
    expect(render(conflict.setWhere).sql).toContain(
      '"manga_progress"."updated_at" <'
    )
  })
})
