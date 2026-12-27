/**
 * URL searches: the image is downloaded here, never by a provider.
 *
 * @module domains/search/__tests__/services/image-search-query-image
 */

import { resetWorld } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  prompts,
  reply,
} from '@lib/ai/__tests__/support/fake-provider'
import { store } from '@lib/ai/__tests__/support/fake-redis'
import { searchWithVisionLlm } from '@search/services/image-search/vision-llm'
import sharp from 'sharp'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@lib/ai/__tests__/support/harness')).env,
}))
vi.mock('@lib/cache/client', async () => ({
  redis: (await import('@lib/ai/__tests__/support/fake-redis')).redis,
}))
vi.mock('@lib/ai/providers/model', async () => ({
  createModel: (await import('@lib/ai/__tests__/support/fake-provider'))
    .createModel,
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))
const fetchMediaAsset = vi.hoisted(() => vi.fn())
vi.mock('@media/services/media-fetch', () => ({ fetchMediaAsset }))

const jpeg = async () =>
  new Uint8Array(
    await sharp({
      create: { width: 8, height: 8, channels: 3, background: '#336699' },
    })
      .jpeg()
      .toBuffer()
  )
beforeEach(() => {
  resetWorld()
  vi.clearAllMocks()
  behaviours.set('groq', reply('{"title_romaji":"X","confidence":0.9}'))
})

describe('URL search', () => {
  it('downloads a URL itself and sends bytes, never the URL', async () => {
    fetchMediaAsset.mockResolvedValue({
      buffer: Buffer.from(await jpeg()),
      mimeType: 'image/jpeg',
    })
    const url = 'https://example.com/a.jpg'
    expect(await searchWithVisionLlm({ url })).toMatchObject({
      confident: true,
    })
    expect(fetchMediaAsset).toHaveBeenCalledWith(url, expect.anything())
    expect(JSON.stringify(prompts)).not.toContain('example.com')
  })

  it('reports a failed download as an error', async () => {
    fetchMediaAsset.mockRejectedValue(new Error('refused'))
    const result = await searchWithVisionLlm({ url: 'https://x.test/a.png' })
    expect(result).toMatchObject({
      configured: true,
      error: expect.any(String),
    })
    expect(store.size).toBe(0)
  })
})
