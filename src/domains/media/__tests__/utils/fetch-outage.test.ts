import { describe, expect, it, vi } from 'vitest'
import { fetchFirstAvailable } from '@media/utils/media-candidates'

vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))

const candidates = ['a', 'b'].map((src) => ({
  id: 1,
  mediaType: 'poster',
  src,
  size: 'large',
}))

describe('fetchFirstAvailable', () => {
  it('flags an answer it gave because another source failed', async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValue(Buffer.from('b'))
    const fetched = await fetchFirstAvailable(candidates, fetch)
    expect(fetched?.isAfterOutage).toBe(true)
  })

  it('does not flag the first source', async () => {
    const fetch = vi.fn().mockResolvedValue(Buffer.from('a'))
    const fetched = await fetchFirstAvailable(candidates, fetch)
    expect(fetched?.isAfterOutage).toBeUndefined()
  })
})
