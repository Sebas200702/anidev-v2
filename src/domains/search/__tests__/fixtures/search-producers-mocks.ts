/**
 * Test fixture: repository mock and reset for the producers service tests.
 *
 * @module domains/search/__tests__/fixtures/search-producers-mocks
 */
import { beforeEach, vi } from 'vitest'

export const createProducersRepositoryMock = () => ({
  getStudios: vi.fn(),
  countStudios: vi.fn(),
  getMagazines: vi.fn(),
  countMagazines: vi.fn(),
})

export const producersQuery = { query: 'pierrot', page: 1, limit: 10 }

/** Clears every mock and makes the repository return empty pages and zero counts. */
export const resetProducersRepositoryEachTest = (
  repository: ReturnType<typeof createProducersRepositoryMock>
) => {
  beforeEach(() => {
    vi.clearAllMocks()
    for (const list of [repository.getStudios, repository.getMagazines])
      list.mockResolvedValue([])
    for (const count of [repository.countStudios, repository.countMagazines])
      count.mockResolvedValue(0)
  })
}
