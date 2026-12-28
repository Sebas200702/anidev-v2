/**
 * A slot holding only blocked artwork is not found, whatever is on disk.
 *
 * @module pages/media/__tests__/media-route-unsafe-artwork
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent', APP_BASE_URL: 'http://x' },
}))
const m = vi.hoisted(() => ({ signature: vi.fn(), optimize: vi.fn() }))
vi.mock('@media/services/asset-signature', () => ({
  getAssetSignature: m.signature,
  toAssetETag: () => '"e"',
}))
vi.mock('@media/services/media', () => ({
  mediaService: { optimizeMedia: m.optimize },
}))
vi.mock('@media/cache/media-cache', () => ({ mediaCache: { key: () => 'k' } }))

import { serveOptimizedMedia } from '@media/utils/media-route/optimized'
import { MediaEntity, MediaSize, MediaType } from '@media/types/media-types'

const parsed = {
  entityType: MediaEntity.ANIME,
  entityId: 30831,
  mediaType: MediaType.CLEARART,
  mediaSize: MediaSize.DEFAULT,
}

describe('serveOptimizedMedia with blocked artwork', () => {
  it.each([undefined, 'oldtag'])(
    'answers 404 without reading the picture (v=%s)',
    async (v) => {
      m.signature.mockResolvedValue({
        hash: 'h',
        tags: [],
        revision: 0,
        isBlocked: true,
      })
      const request = new Request('http://x/media/anime/30831/clearart', {
        headers: { 'if-none-match': '"e"' },
      })

      const response = await serveOptimizedMedia(
        request,
        parsed,
        { v },
        async () => {}
      )

      expect(response.status).toBe(404)
      expect(m.optimize).not.toHaveBeenCalled()
    }
  )
})
