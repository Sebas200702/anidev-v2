import { beforeEach, describe, expect, it, vi } from 'vitest'
import { searchCatalogTool } from '@search/tools'
import { m } from './search-catalog-doubles'
import { ask, found, read, reset } from './search-catalog-support'

vi.mock('@search/services/catalog-search', async () => {
  const { m } = await import('./search-catalog-doubles')
  return { catalogSearchService: { search: m.search } }
})
vi.mock('@anime/services/anime', async () => {
  const { m } = await import('./search-catalog-doubles')
  return { animeService: { getAnimeDetails: m.anime } }
})
vi.mock('@people/services/person', async () => {
  const { m } = await import('./search-catalog-doubles')
  return { personService: { getProfile: m.person, getMusic: m.music } }
})
vi.mock('@people/services/character', () => ({ characterService: {} }))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

beforeEach(() => {
  reset()
})

describe('search_catalog input', () => {
  it.each([
    ['characters', 'a', 2],
    ['staff', 'a', 2],
    ['anime', 'ab', 3],
    ['studios', 'ab', 3],
  ])('tells the minimum of %s for %j', async (catalog, query, minimum) => {
    expect(await ask(catalog, query)).toEqual({
      error: `query too short: ${catalog} needs at least ${minimum} characters`,
    })
    expect(m.search).not.toHaveBeenCalled()
  })

  it.each(['characters', 'staff'])('takes two letters in %s', async (type) => {
    found(type)
    await ask(type, 'ed')
    expect(m.search).toHaveBeenCalled()
  })

  it.each([
    { query: 'bebop', catalog: 'playlists' },
    { query: 'bebop', catalog: 'anime', limit: 500 },
    { query: 'x'.repeat(101), catalog: 'manga' },
    { query: 'a\u0000bc', catalog: 'manga' },
  ])('refuses %o', async (input) => {
    expect(await read(input)).toEqual({ error: 'invalid-input' })
    expect(m.search).not.toHaveBeenCalled()
  })

  it('promises ids only for the catalogs with a *_by_id tool', () => {
    expect(searchCatalogTool.description).toContain(
      'Only anime, manga, characters and staff ids are accepted by the ' +
        '*_by_id tools; no tool accepts the other ids.'
    )
  })
})
