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
const pinnedFetch = vi.hoisted(() => vi.fn())
vi.mock('@streaming/services/upstream-fetch', () => ({ pinnedFetch }))
const lookup = vi.hoisted(() => vi.fn())
vi.mock('node:dns/promises', () => ({ lookup }))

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
  lookup.mockResolvedValue([{ address: '93.184.216.34', family: 4 }])
  behaviours.set('groq', reply('{"title_romaji":"X","confidence":0.9}'))
})

const failed = { configured: true, error: expect.any(String) }

describe('URL search', () => {
  it('downloads a URL itself and sends bytes, never the URL', async () => {
    pinnedFetch.mockResolvedValue(new Response(await jpeg()))
    const url = 'https://example.com/a.jpg'
    expect(await searchWithVisionLlm({ url })).toMatchObject({
      confident: true,
    })
    expect(pinnedFetch).toHaveBeenCalledWith(url, expect.anything())
    expect(JSON.stringify(prompts)).not.toContain('example.com')
  })

  it('reports a failed download as an error', async () => {
    pinnedFetch.mockRejectedValue(new Error('refused'))
    const result = await searchWithVisionLlm({ url: 'https://x.test/a.png' })
    expect(result).toMatchObject(failed)
    expect(store.size).toBe(0)
  })

  it('allows only port 443, redirects included', async () => {
    const url = 'https://example.com:8443/a.jpg'
    expect(await searchWithVisionLlm({ url })).toMatchObject(failed)
    expect(pinnedFetch).not.toHaveBeenCalled()

    pinnedFetch.mockResolvedValue(
      new Response(null, { status: 302, headers: { location: url } })
    )
    const start = 'https://example.com:443/b.jpg'
    expect(await searchWithVisionLlm({ url: start })).toMatchObject(failed)
    expect(pinnedFetch).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['declared', { 'content-length': String(5 * 1024 * 1024 + 1) }, 1],
    ['streamed', undefined, 5 * 1024 * 1024 + 1],
  ])('refuses a %s body over 5 MiB', async (_kind, headers, size) => {
    const body = new Uint8Array(size)
    body.set(await jpeg().then((bytes) => bytes.slice(0, 1)))
    pinnedFetch.mockResolvedValue(new Response(body, { headers }))
    const result = await searchWithVisionLlm({ url: 'https://x.test/a.jpg' })
    expect(result).toMatchObject({ ...failed, error: 'InfraError' })
    expect(pinnedFetch).toHaveBeenCalledTimes(1)
    expect(prompts).toEqual([])
  })
})
