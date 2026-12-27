/**
 * Unit tests for {@link fetchReadableLogoCached}: the readable-logo pick is
 * remembered per anime, so later widths fetch one logo instead of measuring
 * every variant again.
 *
 * @module domains/media/__tests__/services/readable-logo-pick-cache
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { cacheGet, cacheSet } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@lib/cache', () => ({ cacheGet, cacheSet }))
vi.mock('@media/utils/logo-lightness', () => ({
  measureLogoLightness: async (buffer: Buffer) =>
    buffer.toString() === 'light' ? 0.9 : 0.1,
}))

const { fetchReadableLogoCached } = await import(
  '@media/services/readable-logo'
)

const asset = (src: string) => ({
  id: 1,
  mediaType: 'clearlogo',
  src,
  size: 'default',
})
const candidates = [asset('dark'), asset('light')]
const fetchBuffer = vi.fn(async (src: string) => Buffer.from(src))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('fetchReadableLogoCached', () => {
  it('measures the variants once and remembers the pick', async () => {
    cacheGet.mockResolvedValue(null)

    const result = await fetchReadableLogoCached('k', candidates, fetchBuffer)

    expect(result?.asset.src).toBe('light')
    expect(fetchBuffer).toHaveBeenCalledTimes(2)
    expect(cacheSet).toHaveBeenCalledWith(
      'k',
      { src: 'light' },
      expect.objectContaining({ ttlSeconds: expect.any(Number) })
    )
  })

  it('fetches only the remembered pick', async () => {
    cacheGet.mockResolvedValue({ src: 'light' })

    const result = await fetchReadableLogoCached('k', candidates, fetchBuffer)

    expect(result?.asset.src).toBe('light')
    expect(fetchBuffer).toHaveBeenCalledOnce()
    expect(fetchBuffer).toHaveBeenCalledWith('light')
    expect(cacheSet).not.toHaveBeenCalled()
  })

  it('picks again when the remembered logo is no longer a candidate', async () => {
    cacheGet.mockResolvedValue({ src: 'gone' })

    const result = await fetchReadableLogoCached('k', candidates, fetchBuffer)

    expect(result?.asset.src).toBe('light')
    expect(cacheSet).toHaveBeenCalledWith(
      'k',
      { src: 'light' },
      expect.anything()
    )
  })

  it('does not remember a pick made while a variant was down', async () => {
    cacheGet.mockResolvedValue(null)
    const failing = vi.fn(async (src: string) => {
      if (src === 'light') throw new Error('timeout')
      return Buffer.from(src)
    })
    const result = await fetchReadableLogoCached(
      'k',
      [asset('dark'), asset('light')],
      failing
    )
    expect(result).toMatchObject({ isAfterOutage: true })
    expect(cacheSet).not.toHaveBeenCalled()
  })
})
