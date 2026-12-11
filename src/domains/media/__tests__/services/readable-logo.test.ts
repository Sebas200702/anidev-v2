/**
 * Unit tests for {@link fetchReadableLogo}.
 *
 * @module domains/media/__tests__/services/readable-logo
 */
import { describe, expect, it, vi } from 'vitest'

const lightness: Record<string, number> = { dark: 0.1, light: 0.9, mid: 0.5 }
vi.mock('@media/utils/logo-lightness', () => ({
  measureLogoLightness: async (buffer: Buffer) => lightness[buffer.toString()],
}))

const { fetchReadableLogo } = await import('@media/services/readable-logo')

const asset = (src: string) => ({
  id: 1,
  mediaType: 'clearlogo',
  src,
  size: 'default',
})
const fetchBuffer = async (src: string) => Buffer.from(src)

describe('fetchReadableLogo', () => {
  it('swaps a dark preferred logo for the lightest variant', async () => {
    const result = await fetchReadableLogo(
      [asset('dark'), asset('mid'), asset('light')],
      fetchBuffer
    )
    expect(result?.asset.src).toBe('light')
  })

  it('keeps a preferred logo that already reads on dark', async () => {
    const result = await fetchReadableLogo(
      [asset('mid'), asset('light')],
      fetchBuffer
    )
    expect(result?.asset.src).toBe('mid')
  })
})
