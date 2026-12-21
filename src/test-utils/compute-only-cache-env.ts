/**
 * Test helper: registers the compute-only cache store and media URL mocks that people/search service tests share.
 *
 * @module test-utils/compute-only-cache-env
 * @remarks
 * Load it with `await vi.hoisted(() => import('@/test-utils/compute-only-cache-env'))` before importing the service,
 * then import `cache` from it to assert on `withStaleCache`. Not a test file (no `.test` suffix).
 */
import { vi } from 'vitest'
import { mediaUrlModule } from '@shared/__tests__/helpers/media-url-mock'
import { computeOnlyCacheStore } from './cache-store-mock'

/** Fakes behind the mocked cache modules. */
export const cache = computeOnlyCacheStore()

vi.mock('@lib/cache/cache-primitives', () => cache.primitives)
vi.mock('@lib/cache/cache-store', () => cache.store)
vi.mock('@media/mappers/media-url', () => mediaUrlModule())
