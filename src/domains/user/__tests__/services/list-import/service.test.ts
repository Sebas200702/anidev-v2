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
const {
  fetchAniListList,
  fetchMalList,
  findMissing,
  importListEntries,
  mockEnv,
} = m

vi.mock('@config/env', () => ({ env: m.mockEnv }))
vi.mock('@user/services/list-import/anilist-client', () => ({
  fetchAniListList: m.fetchAniListList,
}))
vi.mock('@user/services/list-import/mal-client', () => ({
  fetchMalList: m.fetchMalList,
}))
vi.mock('@user/repositories/catalog-ids', () => ({
  catalogIdsRepository: { findMissing: m.findMissing },
}))
vi.mock('@user/repositories/list-import', () => ({
  importListRepository: { importListEntries: m.importListEntries },
}))

const { listImportService } = await import('@user/services/list-import')

resetListImportMocks(m)

describe('listImportService.importList', () => {
  it('uses AniList without any credential, capped at 5000', async () => {
    mockEnv.MAL_CLIENT_ID = undefined
    fetchAniListList.mockResolvedValue({ entries: [], truncated: false })

    await listImportService.importList('u1', {
      provider: 'anilist',
      username: 'alice',
    })

    expect(fetchAniListList).toHaveBeenCalledWith('alice', 5000)
    expect(fetchMalList).not.toHaveBeenCalled()
  })

  it('uses MAL with the configured client id', async () => {
    fetchMalList.mockResolvedValue({ entries: [], truncated: false })

    await listImportService.importList('u1', {
      provider: 'mal',
      username: 'bob',
    })

    expect(fetchMalList).toHaveBeenCalledWith('bob', 'client-id', 5000)
  })

  it('answers PROVIDER_NOT_CONFIGURED for MAL without client id and never fetches', async () => {
    mockEnv.MAL_CLIENT_ID = undefined

    await expect(
      listImportService.importList('u1', { provider: 'mal', username: 'bob' })
    ).rejects.toMatchObject({ code: 'PROVIDER_NOT_CONFIGURED' })
    expect(fetchMalList).not.toHaveBeenCalled()
  })

  it('counts null ids and ids missing from the catalog as unmatched', async () => {
    fetchAniListList.mockResolvedValue({
      entries: [entry(1), entry(null), entry(2), entry(3)],
      truncated: false,
    })
    findMissing.mockResolvedValue({ genres: [], studios: [], animes: [3] })
    importListEntries.mockResolvedValue({ created: 1, updated: 0 })

    const summary = await listImportService.importList('u1', {
      provider: 'anilist',
      username: 'alice',
    })

    expect(findMissing).toHaveBeenCalledWith({ animes: [1, 2, 3] })
    expect(
      importListEntries.mock.calls[0][1].map(
        (row: { animeId: number }) => row.animeId
      )
    ).toEqual([1, 2])
    expect(summary).toEqual({
      provider: 'anilist',
      username: 'alice',
      fetched: 4,
      created: 1,
      updated: 0,
      skipped: 1,
      unmatched: 2,
      truncated: false,
    })
  })

  it('does not touch the database when nothing matched', async () => {
    fetchAniListList.mockResolvedValue({
      entries: [entry(null)],
      truncated: false,
    })

    const summary = await listImportService.importList('u1', {
      provider: 'anilist',
      username: 'alice',
    })

    expect(importListEntries).not.toHaveBeenCalled()
    expect(summary).toMatchObject({
      fetched: 1,
      created: 0,
      skipped: 0,
      unmatched: 1,
    })
  })
})
