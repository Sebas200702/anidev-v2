/**
 * Shared mocks and request helper of the `/media` route specs.
 *
 * @module pages/media/__tests__/support/media-route
 * @remarks Import it before anything that loads the route.
 */
import { vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  service: {
    parsePath: vi.fn(),
    optimizeMedia: vi.fn(),
    fetchRawMedia: vi.fn(),
  },
  signature: vi.fn(),
  redis: { eval: vi.fn() },
}))
vi.mock('@media/services/media', () => ({ mediaService: mocks.service }))
vi.mock('@media/services/asset-signature', () => ({
  getAssetSignature: mocks.signature,
  toAssetETag: (key: string) => `"${key}"`,
}))
vi.mock('@lib/cache/client', () => ({ redis: mocks.redis }))
vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'production',
    LOG_LEVEL: 'silent',
    APP_BASE_URL: 'http://x',
  },
}))

import { GET } from '@/pages/media/[...path]'

export const { service, signature, redis } = mocks

/** Clears every call and names a large poster, within budget. */
export const resetRoute = (): void => {
  vi.clearAllMocks()
  redis.eval.mockResolvedValue([1, 60])
  service.parsePath.mockReturnValue({
    entityType: 'anime',
    entityId: 1,
    mediaType: 'poster',
    mediaSize: 'large',
  })
}

export const get = (
  query = '',
  headers?: Record<string, string>,
  path = 'anime/1/poster/large'
) =>
  GET({
    request: new Request(`http://x/media/${path}${query}`, { headers }),
    params: { path },
  } as unknown as Parameters<typeof GET>[0]) as Promise<Response>
