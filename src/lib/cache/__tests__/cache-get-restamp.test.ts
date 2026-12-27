import { describe, expect, it, vi } from 'vitest'
import { loadEntityRevisions } from '@utils/entity-revision'

vi.mock('@lib/cache/client', () => ({
  redis: {
    get: vi.fn(async () =>
      JSON.stringify({ url: '/media/anime/1/poster?r=2&e=0' })
    ),
  },
}))
vi.mock('@config/env', () => ({
  env: { APP_BASE_URL: 'http://x', LOG_LEVEL: 'silent' },
}))

import { cacheGet } from '@lib/cache/cache-primitives'

describe('cacheGet', () => {
  it('returns picture URLs with the revision of today', async () => {
    loadEntityRevisions(
      [
        { entityType: '*', entityId: 0, revision: 10 },
        { entityType: 'anime', entityId: 1, revision: 71 },
      ],
      { isFull: true }
    )
    await expect(cacheGet('k')).resolves.toEqual({
      url: '/media/anime/1/poster?r=2&e=1z',
    })
  })
})
