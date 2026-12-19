/**
 * Test helper: repository handles and module stubs shared by the manga list service tests.
 *
 * @module domains/manga/__tests__/helpers/manga-list-mocks
 */
import { vi } from 'vitest'

export const createMangaListHandles = () => ({
  getList: vi.fn(),
  getCount: vi.fn(),
})

/** `@manga/mappers/manga-mapper` stub: every work maps to a recognizable card. */
export const mangaMapperMock = () => ({
  mapMangaCard: (work: { malId: number }) => ({
    malId: work.malId,
    card: true,
  }),
})

/** `@manga/repositories/manga-list` stub wired to the given handles. */
export const mangaListRepoMock = (
  h: ReturnType<typeof createMangaListHandles>
) => ({
  mangaListRepository: { getMangaList: h.getList, countMangaList: h.getCount },
})
