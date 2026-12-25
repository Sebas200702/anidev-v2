/**
 * Continue list and manga progress repositories with a stubbed query builder.
 * The SQL itself (latest per anime, finished filter, cascade) is covered by
 * `continue.integration.test.ts` against a real Postgres.
 *
 * @module domains/user/__tests__/repositories/continue-repositories
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  chainRecording,
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { select, selectDistinctOn, insert, remove } = vi.hoisted(() => ({
  select: vi.fn(),
  selectDistinctOn: vi.fn(),
  insert: vi.fn(),
  remove: vi.fn(),
}))
vi.mock('@db/client', () => ({
  db: { select, selectDistinctOn, insert, delete: remove },
}))

const { continueRepository } = await import('@user/repositories/continue')
const { mangaProgressRepository } = await import(
  '@user/repositories/manga-progress'
)

const entry = {
  mangaId: 13,
  source: 'mangadex',
  chapterId: '5',
  chapterNumber: 5,
  page: 2,
  pageCount: 9,
}

beforeEach(() => vi.clearAllMocks())

describe('continueRepository', () => {
  it('reads the latest unfinished episode per anime, newest first', async () => {
    const rows = [{ animeId: 1 }]
    selectDistinctOn.mockReturnValue(chainResolving([]))
    const { chain, calls } = chainRecording(rows)
    select.mockReturnValue(chain)
    await expect(continueRepository.findAnime('u1', 20)).resolves.toBe(rows)
    expect(calls.limit).toEqual([20])
    expect(select.mock.calls[0]?.[0]).toMatchObject({
      titleEnglish: expect.anything(),
      titleJapanese: expect.anything(),
    })
  })

  it('reads the manga still in progress', async () => {
    const rows = [{ mangaId: 13 }]
    const { chain, calls } = chainRecording(rows)
    select.mockReturnValue(chain)
    await expect(continueRepository.findManga('u1', 20)).resolves.toBe(rows)
    expect(calls.limit).toEqual([20])
    // Besides the list itself there are the next-chapter and removal subqueries.
    expect(select.mock.calls.map(([fields]) => fields)).toContainEqual(
      expect.objectContaining({
        titleEnglish: expect.anything(),
        titleJapanese: expect.anything(),
      })
    )
  })

  it('wraps database failures', async () => {
    selectDistinctOn.mockImplementation(throwOnQuery)
    select.mockImplementation(throwOnQuery)
    await expect(continueRepository.findAnime('u1', 20)).rejects.toBeInstanceOf(
      InfraError
    )
    await expect(continueRepository.findManga('u1', 20)).rejects.toBeInstanceOf(
      InfraError
    )
  })
})

describe('continueRepository removals', () => {
  const at = new Date(0)

  it('dismiss answers the date it replaced, or null', async () => {
    const { chain, calls } = chainRecording(undefined)
    insert.mockReturnValue(chain)
    select.mockReturnValue(chainResolving([{ dismissedAt: at }]))
    await expect(continueRepository.dismiss('u1', 'anime', 1)).resolves.toBe(at)
    expect(calls.values?.[0]).toMatchObject({ kind: 'anime', mediaId: 1 })
    select.mockReturnValue(chainResolving([]))
    await expect(
      continueRepository.dismiss('u1', 'anime', 1)
    ).resolves.toBeNull()
  })

  it('restore without a date deletes the removal', async () => {
    const { chain, calls } = chainRecording(undefined)
    remove.mockReturnValue(chain)
    await continueRepository.restore('u1', 'anime', 1, null)
    expect(calls.where).toBeDefined()
    expect(insert).not.toHaveBeenCalled()
  })

  it('restore with a date writes that date back', async () => {
    const { chain, calls } = chainRecording(undefined)
    insert.mockReturnValue(chain)
    await continueRepository.restore('u1', 'manga', 2, at)
    expect(calls.values?.[0]).toMatchObject({
      userId: 'u1',
      kind: 'manga',
      mediaId: 2,
      dismissedAt: at,
    })
    expect(calls.onConflictDoUpdate?.[0]).toMatchObject({
      set: { dismissedAt: at },
    })
    expect(remove).not.toHaveBeenCalled()
  })
})

describe('mangaProgressRepository.upsert', () => {
  it('upserts one row per (user, manga) with the position', async () => {
    const { chain, calls } = chainRecording(undefined)
    insert.mockReturnValue(chain)
    await mangaProgressRepository.upsert('u1', entry)
    expect(calls.values?.[0]).toMatchObject({
      userId: 'u1',
      mangaId: 13,
      page: 2,
      pageCount: 9,
    })
    expect(calls.onConflictDoUpdate?.[0]).toMatchObject({
      set: { page: 2, chapterId: '5' },
    })
  })

  it('answers 404 when the manga does not exist', async () => {
    insert.mockImplementation(() => {
      throw Object.assign(new Error('fk'), {
        code: '23503',
        constraint: 'manga_progress_manga_id_manga_mal_id_fk',
      })
    })
    await expect(
      mangaProgressRepository.upsert('u1', entry)
    ).rejects.toMatchObject({ code: 'MANGA_NOT_FOUND' })
  })

  it('wraps any other database failure', async () => {
    insert.mockImplementation(throwOnQuery)
    await expect(
      mangaProgressRepository.upsert('u1', entry)
    ).rejects.toBeInstanceOf(InfraError)
  })
})
