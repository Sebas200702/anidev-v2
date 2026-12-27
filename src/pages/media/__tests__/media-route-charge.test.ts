/**
 * What `/media` charges to the strict budget, with the real limiter.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const service = vi.hoisted(() => ({
  parsePath: vi.fn(),
  optimizeMedia: vi.fn(),
  fetchRawMedia: vi.fn(),
}))
vi.mock('@media/services/media', () => ({ mediaService: service }))
const signature = vi.hoisted(() => vi.fn())
vi.mock('@media/services/asset-signature', () => ({
  getAssetSignature: signature,
  toAssetETag: (key: string) => `"${key}"`,
}))
const spent = vi.hoisted(() => new Map<string, number>())
vi.mock('@lib/cache/client', () => ({
  redis: {
    eval: vi.fn(async (_: string, __: number, key: string) => {
      spent.set(key, (spent.get(key) ?? 0) + 1)
      return [spent.get(key), 60]
    }),
  },
}))
vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'production',
    LOG_LEVEL: 'silent',
    APP_BASE_URL: 'http://x',
  },
}))

import { GET } from '@/pages/media/[...path]'

const get = (id: number) => {
  const path = `anime/${id}/poster/large`
  return GET({
    request: new Request(`http://x/media/${path}?w=320`, {
      headers: { 'cf-connecting-ip': '198.51.100.7' },
    }),
    params: { path },
  } as unknown as Parameters<typeof GET>[0]) as Promise<Response>
}

const charged = () => [...spent.values()].reduce((a, b) => a + b, 0)

/** An unknown slot: the signature reads the database, then the bytes miss. */
const cold = () => {
  signature.mockImplementation(async (_, options) => {
    await options?.onRead?.()
    return { hash: 'h', tags: [] }
  })
  service.optimizeMedia.mockImplementation(async (_, __, hooks) => {
    await hooks.onCacheMiss()
    return { buffer: Buffer.from('x'), mimeType: 'image/webp' }
  })
}

beforeEach(() => {
  spent.clear()
  vi.clearAllMocks()
  service.parsePath.mockReturnValue({
    entityType: 'anime',
    entityId: 1,
    mediaType: 'poster',
    mediaSize: 'large',
  })
  cold()
})

describe('GET /media miss charge', () => {
  it('lets one visitor load a cold gallery of 250 pictures', async () => {
    const statuses = []
    for (let id = 1; id <= 250; id++) statuses.push((await get(id)).status)
    expect(statuses.every((status) => status === 200)).toBe(true)
    expect(charged()).toBe(250)
  })

  it('stops reading the database for made-up ids once over budget', async () => {
    let reads = 0
    signature.mockImplementation(async (_, options) => {
      await options?.onRead?.()
      reads++
      return { hash: 'h', tags: [] }
    })
    for (let id = 1; id <= 400; id++) await get(id)
    expect(reads).toBe(300)
    expect((await get(401)).status).toBe(429)
  })
})
