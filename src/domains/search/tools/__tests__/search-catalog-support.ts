import { m } from './search-catalog-doubles'
import { DomainError } from '@shared/errors/domain-error'
import { searchCatalogTool } from '@search/tools'
import { vi } from 'vitest'

export const read = async (input: unknown) =>
  JSON.parse((await searchCatalogTool.call(input)).split('\n')[1])
const extra = { imageUrl: 'https://x.test/a.webp', score: 9 }
export const found = (type: string, ...list: object[]) =>
  m.search.mockResolvedValue({
    value: { type, total: 40, list: list.map((c) => ({ ...extra, ...c })) },
  })
export const ask = (catalog: string, query = 'bebop') =>
  read({ query, catalog })

/** Anime 9 is adult: the details service does not know it. */
export const animeDetails = async (id: number) => {
  if (id === 9) throw new DomainError('ANIME_NOT_FOUND', 'x')
  return {
    value: {
      malId: id,
      title: 'x',
      year: 1998,
      status: 'Finished Airing',
      genres: [],
      themes: [],
      demographics: [],
      synopsis: 's',
    },
  }
}
/** Person 2 has no credit outside adult entries. */
export const profile = async (id: number) => ({
  value: {
    malId: id,
    name: 'x',
    givenName: null,
    familyName: null,
    birthday: null,
    gender: null,
    about: null,
    counts: {
      voices: 0,
      animeCredits: id === 2 ? 0 : 1,
      mangaCredits: 0,
      music: 0,
    },
  },
})

export const reset = () => {
  vi.clearAllMocks()
  m.anime.mockImplementation(animeDetails)
  m.person.mockImplementation(profile)
  m.music.mockResolvedValue({ value: { list: [], total: 0 } })
}
