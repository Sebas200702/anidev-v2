/**
 * What `/media` charges to the strict budget, with the real limiter.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  get,
  redis,
  resetRoute,
  service,
  signature,
} from './support/media-route'

const spent = new Map<string, number>()

const request = (id: number) =>
  get(
    '?w=320',
    { 'cf-connecting-ip': '198.51.100.7' },
    `anime/${id}/poster/large`
  )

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
  resetRoute()
  redis.eval.mockImplementation(async (_: string, __: number, key: string) => {
    spent.set(key, (spent.get(key) ?? 0) + 1)
    return [spent.get(key), 60]
  })
  cold()
})

describe('GET /media miss charge', () => {
  it('lets one visitor load a cold gallery of 250 pictures', async () => {
    const statuses = []
    for (let id = 1; id <= 250; id++) statuses.push((await request(id)).status)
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
    for (let id = 1; id <= 400; id++) await request(id)
    expect(reads).toBe(300)
    expect((await request(401)).status).toBe(429)
  })
})
