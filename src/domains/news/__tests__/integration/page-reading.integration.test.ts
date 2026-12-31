/** The failures of a page, on a real Dragonfly: it outlives the worker. */
import { describe, expect, it, vi } from 'vitest'
import type { PageReading } from '@news/cache/page-reading'

vi.mock('@config/env', () => ({ env: { REDIS_URL: process.env.REDIS_URL } }))

const URLS = [`https://example.test/${crypto.randomUUID()}`, 'https://b.test/']
const reading: PageReading = {
  hash: 'h',
  failures: 1,
  until: Date.now() + 3_600_000,
}
const load = async () => {
  vi.resetModules()
  return (await import('@news/cache/page-reading')).pageReading
}

const enabled = !!process.env.RUN_DB_TESTS
describe.skipIf(!enabled)('the readings kept', () => {
  it('are found by a worker that starts again, in any order of pages', async () => {
    expect(await (await load()).get(URLS)).toBeNull()
    await (await load()).set(URLS, reading)
    expect(await (await load()).get(URLS.toReversed())).toEqual(reading)
  })

  it('outlive the 3 days a held draft is judged again', async () => {
    await (await load()).set(URLS, reading)
    const { redis } = await import('@lib/cache/client')
    const keys = await redis.keys('news:reading:*')
    const ttls = await Promise.all(keys.map((key) => redis.ttl(key)))
    expect(Math.min(...ttls)).toBeGreaterThan(3 * 86_400)
  })
})
