/**
 * Unit tests for {@link fetchReadableLogo}.
 *
 * @module domains/media/__tests__/services/readable-logo
 */
import { describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'

const lightness: Record<string, number | null> = {
  blank: null,
  dark: 0.1,
  dim: 0.2,
  light: 0.9,
  mid: 0.5,
  white: 1,
}
vi.mock('@lib/cache', () => ({ cacheGet: vi.fn(), cacheSet: vi.fn() }))
vi.mock('@media/utils/logo-lightness', () => ({
  measureLogoLightness: async (buffer: Buffer) => lightness[buffer.toString()],
}))

const { fetchLogoOnLight, fetchReadableLogo } = await import(
  '@media/services/readable-logo'
)

const asset = (src: string) => ({
  id: 1,
  mediaType: 'clearlogo',
  src,
  size: 'default',
})
const fetchBuffer = async (src: string) => Buffer.from(src)
const missing = () =>
  new InfraError('EXTERNAL_API_ERROR', 'gone', { status: 404 })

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

  it('keeps a dark preferred logo when no variant is lighter enough', async () => {
    const result = await fetchReadableLogo(
      [asset('dark'), asset('dim')],
      fetchBuffer
    )
    expect(result?.asset.src).toBe('dark')
  })

  it('falls back to the candidates past the measured head when all are gone', async () => {
    const head = ['a', 'b', 'c', 'd'].map(asset)
    const result = await fetchReadableLogo(
      [...head, asset('light')],
      async (src) => {
        if (src === 'light') return Buffer.from(src)
        throw missing()
      }
    )
    expect(result?.asset.src).toBe('light')
  })

  it('swaps a blank transparent logo for a visible lighter variant', async () => {
    const result = await fetchReadableLogo(
      [asset('blank'), asset('light')],
      fetchBuffer
    )
    expect(result?.asset.src).toBe('light')
  })

  it('rethrows an outage instead of falling back', async () => {
    const outage = new InfraError('EXTERNAL_API_ERROR', 'down', { status: 502 })
    await expect(
      fetchReadableLogo([asset('dark'), asset('light')], async (src) => {
        if (src === 'dark') throw outage
        throw missing()
      })
    ).rejects.toBe(outage)
  })
})

describe('fetchLogoOnLight', () => {
  it.each([
    ['the first one dark enough', ['light', 'mid', 'dark'], 'mid'],
    ['the darkest when none is', ['white', 'light'], 'light'],
  ])('picks %s', async (_, sources, expected) => {
    const result = await fetchLogoOnLight(sources.map(asset), fetchBuffer)
    expect(result?.asset.src).toBe(expected)
  })

  it('prefers a language of the site over a darker logo', async () => {
    const result = await fetchLogoOnLight(
      [{ ...asset('dark'), language: 'ita' }, asset('mid')],
      fetchBuffer
    )
    expect(result?.asset.src).toBe('mid')
  })

  it('does not pick a blank transparent logo over a visible logo', async () => {
    const withDark = await fetchLogoOnLight(
      [asset('blank'), asset('mid')],
      fetchBuffer
    )
    expect(withDark?.asset.src).toBe('mid')

    const withLightOnly = await fetchLogoOnLight(
      [asset('blank'), asset('light')],
      fetchBuffer
    )
    expect(withLightOnly?.asset.src).toBe('light')
  })

  it('moves on when the compared ones are gone', async () => {
    const only = { ...asset('dark'), language: 'ita' }
    const result = await fetchLogoOnLight([asset('mid'), only], async (src) => {
      if (src === 'mid') throw missing()
      return Buffer.from(src)
    })
    expect(result?.asset.src).toBe('dark')
  })
})
