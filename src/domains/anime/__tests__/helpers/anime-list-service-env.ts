/**
 * Registers the module mocks the anime list service tests share: silent env, missing cache, filter mapper and
 * the list repository. Load it with `await vi.hoisted(() => import(...))`.
 *
 * @module domains/anime/__tests__/helpers/anime-list-service-env
 */
import { vi } from 'vitest'
import '@/test-utils/missing-cache-env'

/** Spies behind the mocked `animeListRepository`. */
export const listRepo = {
  getAnimeList: vi.fn(),
  getAnimeListCount: vi.fn(),
}

vi.mock('@anime/mappers/anime-filters', () => ({
  mapAnimeFilters: (p: Record<string, unknown>) => ({ ...p, mapped: true }),
}))
vi.mock('@anime/repositories/anime-list', () => ({
  animeListRepository: listRepo,
}))
