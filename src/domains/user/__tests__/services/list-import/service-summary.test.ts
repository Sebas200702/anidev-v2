import { describe, expect, it, vi } from 'vitest'
import {
  entry,
  resetListImportMocks,
} from '@user/__tests__/helpers/list-import-service-kit'

const m = await vi.hoisted(async () =>
  (
    await import('@user/__tests__/helpers/list-import-service-kit')
  ).createListImportMocks()
)
const { fetchAniListList, fetchMalList, importListEntries } = m

vi.mock('@config/env', () => ({ env: m.mockEnv }))
vi.mock('@user/repositories/list-import', () => ({
  importListRepository: { importListEntries: m.importListEntries },
}))
vi.mock('@user/repositories/catalog-ids', () => ({
  catalogIdsRepository: { findMissing: m.findMissing },
}))
vi.mock('@user/services/list-import/mal-client', () => ({
  fetchMalList: m.fetchMalList,
}))
vi.mock('@user/services/list-import/anilist-client', () => ({
  fetchAniListList: m.fetchAniListList,
}))

const { listImportService } = await import('@user/services/list-import')

resetListImportMocks(m)

describe('listImportService.importList summary and rows', () => {
  it('computes skipped as matched - created - updated and passes truncated through', async () => {
    fetchAniListList.mockResolvedValue({
      entries: [entry(1), entry(2), entry(3), entry(4)],
      truncated: true,
    })
    importListEntries.mockResolvedValue({ created: 1, updated: 1 })

    const summary = await listImportService.importList('u1', {
      provider: 'anilist',
      username: 'alice',
    })

    expect(summary).toMatchObject({ skipped: 2, unmatched: 0, truncated: true })
  })

  it('dedupes by malId keeping the newest entry', async () => {
    fetchAniListList.mockResolvedValue({
      entries: [
        { ...entry(1, '2026-01-01T00:00:00Z'), score: 5 },
        { ...entry(1, '2026-03-01T00:00:00Z'), score: 9 },
        { ...entry(1, '2026-02-01T00:00:00Z'), score: 7 },
      ],
      truncated: false,
    })
    importListEntries.mockResolvedValue({ created: 1, updated: 0 })

    await listImportService.importList('u1', {
      provider: 'anilist',
      username: 'alice',
    })

    const rows = importListEntries.mock.calls[0][1]
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ animeId: 1, score: 9 })
  })

  it('counts deduped entries as skipped so the summary always sums to fetched', async () => {
    fetchAniListList.mockResolvedValue({
      entries: [
        entry(1),
        entry(1, '2026-02-01T00:00:00Z'),
        entry(2),
        entry(null),
      ],
      truncated: false,
    })
    importListEntries.mockResolvedValue({ created: 2, updated: 0 })

    const summary = await listImportService.importList('u1', {
      provider: 'anilist',
      username: 'alice',
    })

    expect(summary).toMatchObject({
      fetched: 4,
      created: 2,
      updated: 0,
      skipped: 1,
      unmatched: 1,
    })
    expect(
      summary.created + summary.updated + summary.skipped + summary.unmatched
    ).toBe(summary.fetched)
  })

  it('writes for the caller with rows mapped from the entries', async () => {
    fetchAniListList.mockResolvedValue({
      entries: [
        {
          malId: 5,
          status: 'on_hold' as const,
          score: 6.5,
          episodesWatched: 3,
          updatedAt: new Date('2026-04-01T00:00:00Z'),
        },
      ],
      truncated: false,
    })
    importListEntries.mockResolvedValue({ created: 1, updated: 0 })

    await listImportService.importList('u1', {
      provider: 'anilist',
      username: 'alice',
    })

    expect(importListEntries).toHaveBeenCalledWith('u1', [
      {
        animeId: 5,
        status: 'on_hold',
        score: 6.5,
        episodesWatched: 3,
        updatedAt: new Date('2026-04-01T00:00:00Z'),
      },
    ])
  })

  it.each([
    ['anilist', fetchAniListList],
    ['mal', fetchMalList],
  ] as const)(
    'propagates %s client rejections unchanged',
    async (provider, client) => {
      const failure = new Error('upstream')
      client.mockRejectedValue(failure)

      await expect(
        listImportService.importList('u1', { provider, username: 'alice' })
      ).rejects.toBe(failure)
      expect(importListEntries).not.toHaveBeenCalled()
    }
  )
})
