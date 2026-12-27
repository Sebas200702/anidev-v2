import { describe, expect, it, vi } from 'vitest'
import { enrichCatalogPage } from '@search/services/catalog-search/enrich'

const warn = vi.hoisted(() => vi.fn())
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn, error: vi.fn() },
}))
vi.mock('@search/repositories/search-enrichment', () => ({
  searchEnrichmentRepository: {
    getAnime: vi.fn(async () => {
      throw Object.assign(new Error('SELECT secret query'), {
        code: 'DB_ERROR',
      })
    }),
  },
}))
vi.mock('@search/mappers/search-enrichment', () => ({
  mergeAnimeCard: (card: unknown) => card,
}))

describe('a failed enrichment', () => {
  it('logs the name and code of the error only', async () => {
    const page = { type: 'anime', list: [{ malId: 1 }], total: 1 }
    await enrichCatalogPage(page as never)
    expect(warn).toHaveBeenCalledWith(
      { error: 'Error', code: 'DB_ERROR', type: 'anime' },
      'search card enrichment unavailable'
    )
    expect(JSON.stringify(warn.mock.calls)).not.toContain('secret')
  })
})
