/**
 * Tests for the process-wide sharp configuration unit.
 *
 * @module domains/media/__tests__/utils/sharp
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { concurrency, cache, sharpMock } = vi.hoisted(() => {
  const concurrency = vi.fn()
  const cache = vi.fn()
  return {
    concurrency,
    cache,
    sharpMock: Object.assign(vi.fn(), { concurrency, cache }),
  }
})

vi.mock('sharp', () => ({ default: sharpMock }))

describe('sharp unit', () => {
  beforeEach(() => {
    vi.resetModules()
    concurrency.mockClear()
    cache.mockClear()
  })

  it('limits libvips to one thread per image and disables its cache', async () => {
    await import('@media/utils/sharp')

    expect(concurrency).toHaveBeenCalledWith(1)
    expect(cache).toHaveBeenCalledWith(false)
  })

  it('re-exports the configured sharp default', async () => {
    const { sharp } = await import('@media/utils/sharp')

    expect(sharp).toBe(sharpMock)
  })
})
