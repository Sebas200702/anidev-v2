/**
 * Registers the module mocks the music list service tests share: silent env, missing cache, filter mapper and the
 * list/relation/stream/anime repositories. Load it with `await vi.hoisted(() => import(...))`.
 *
 * @module domains/music/__tests__/helpers/music-list-service-env
 */
import { vi } from 'vitest'
import { missingCachePrimitives } from '@/test-utils/cache-store-mock'

/** Spies behind the mocked music repositories. */
export const musicRepos = {
  getMusicList: vi.fn(),
  getMusicListCount: vi.fn(),
  findArtistsByMusicIds: vi.fn(),
  findStreamsByMusicIds: vi.fn(),
  findFirstAnimeByMusicIds: vi.fn(),
}

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_BASE_URL: 'http://localhost',
  },
}))
vi.mock('@lib/cache/cache-primitives', () => missingCachePrimitives())
vi.mock('@music/mappers/music-filters', () => ({
  mapMusicListFilters: (p: unknown) => p,
}))
vi.mock('@music/repositories/music-list', () => ({
  musicListRepository: {
    getMusicList: musicRepos.getMusicList,
    getMusicListCount: musicRepos.getMusicListCount,
  },
}))
vi.mock('@music/repositories/music-relation', () => ({
  musicRelationRepository: {
    findArtistsByMusicIds: musicRepos.findArtistsByMusicIds,
  },
}))
vi.mock('@music/repositories/music-stream', () => ({
  musicStreamRepository: {
    findStreamsByMusicIds: musicRepos.findStreamsByMusicIds,
  },
}))
vi.mock('@music/repositories/anime-music', () => ({
  animeMusicRepository: {
    findFirstAnimeByMusicIds: musicRepos.findFirstAnimeByMusicIds,
  },
}))
