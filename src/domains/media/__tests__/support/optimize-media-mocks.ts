/**
 * Mocks the `optimizeMedia` specs share.
 *
 * @module domains/media/__tests__/support/optimize-media-mocks
 * @remarks Import it before loading the service; `@lib/cache` stays with each
 * spec.
 */
import { vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  resolveMediaCandidates: vi.fn(),
  fetchImageBuffer: vi.fn(),
  optimize: vi.fn(),
}))

vi.mock('@media/services/asset-signature', () => ({
  getAssetSignature: () => Promise.resolve({ hash: '', tags: [] }),
  toAssetETag: (key: string) => `"${key}"`,
}))
vi.mock('@media/repositories/episode-media', () => ({
  episodeMediaRepository: { findAnimeId: vi.fn() },
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))
vi.mock('@media/config', () => ({
  mediaServiceConfig: {
    defaultPlaceholderUrl: 'http://localhost/placeholder.webp',
  },
}))
vi.mock('@media/utils/image/optimize-util', () => ({
  normalizeOptimizeOptions: (o: unknown) => o,
}))
vi.mock('@media/cache/media-cache', () => ({
  mediaCache: { key: () => 'k', get: mocks.cacheGet, set: mocks.cacheSet },
}))
vi.mock('@media/services/resolve-media', () => ({
  resolveMediaCandidates: mocks.resolveMediaCandidates,
}))
vi.mock('@media/services/fetch-image-buffer', () => ({
  fetchImageBuffer: mocks.fetchImageBuffer,
}))
vi.mock('@media/services/image-optimizer', () => ({
  optimizeMediaImageBuffer: mocks.optimize,
}))

export const {
  cacheGet,
  cacheSet,
  resolveMediaCandidates,
  fetchImageBuffer,
  optimize,
} = mocks
