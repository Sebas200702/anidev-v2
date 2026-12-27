/**
 * `POST /api/search/image` has its own rate-limit bucket.
 *
 * @module middleware/__tests__/image-search-rate-limit
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache/client', () => ({ redis: { eval: vi.fn() } }))

const { resolveRateLimit } = await import('@middleware/rate-limit')

describe('image search bucket', () => {
  it.each(['/api/search/image', '/api/search/image/'])(
    'gives %s 10 searches a minute per IP',
    (path) => {
      expect(resolveRateLimit(path, '1.2.3.4', 'POST')).toEqual({
        keys: ['rl:image-search:1.2.3.4'],
        limit: 10,
      })
    }
  )

  it('leaves feedback and other methods on their own buckets', () => {
    const keys = (path: string, method: string) =>
      resolveRateLimit(path, 'ip', method)?.keys
    expect(keys('/api/search/image/feedback', 'POST')).toEqual([
      'rl:image-feedback:ip',
    ])
    expect(keys('/api/search/image', 'GET')).toEqual(['rl:gen:ip'])
  })
})
