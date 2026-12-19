import { beforeEach, vi } from 'vitest'

/** Mock handles the list-import service tests wire into `vi.mock`. */
export const createListImportMocks = () => ({
  fetchAniListList: vi.fn(),
  fetchMalList: vi.fn(),
  findMissing: vi.fn(),
  importListEntries: vi.fn(),
  mockEnv: { MAL_CLIENT_ID: 'client-id' as string | undefined },
})

export type ListImportMocks = ReturnType<typeof createListImportMocks>

export const entry = (
  malId: number | null,
  updatedAt = '2026-01-01T00:00:00Z'
) => ({
  malId,
  status: 'completed' as const,
  score: 9,
  episodesWatched: 12,
  updatedAt: new Date(updatedAt),
})

/** Registers the per-test reset every list-import service test needs. */
export const resetListImportMocks = (mocks: ListImportMocks) => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.mockEnv.MAL_CLIENT_ID = 'client-id'
    mocks.findMissing.mockResolvedValue({
      genres: [],
      studios: [],
      animes: [],
    })
    mocks.importListEntries.mockResolvedValue({ created: 0, updated: 0 })
  })
}
