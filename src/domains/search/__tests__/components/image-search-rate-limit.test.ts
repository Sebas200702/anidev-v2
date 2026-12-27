/**
 * A 429 of the image search says what happened and when to retry.
 *
 * @module domains/search/__tests__/components/image-search-rate-limit
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { submitImageSearch } from '@search/components/search-bar/image-search/submit-image-search'

const answer = (headers?: Record<string, string>) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({ error: 'Too many requests' }, { status: 429, headers })
    )
  )

afterEach(() => vi.unstubAllGlobals())

describe('image search rate limit', () => {
  it.each([
    [undefined, 'Try again in a minute.'],
    [{ 'Retry-After': '60' }, 'Try again in a minute.'],
    [{ 'Retry-After': '12' }, 'Try again in 12 seconds.'],
    [{ 'Retry-After': '1' }, 'Try again in 1 second.'],
    [{ 'Retry-After': 'soon' }, 'Try again in a minute.'],
  ])('with %o says "%s"', async (headers, when) => {
    answer(headers)
    expect(
      await submitImageSearch({ file: null, url: 'https://a/b.png' })
    ).toEqual({ error: `Too many image searches. ${when}` })
  })
})
