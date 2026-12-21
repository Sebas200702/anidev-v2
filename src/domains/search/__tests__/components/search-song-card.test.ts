/**
 * Unit tests for the song card helpers: store links and waveform.
 *
 * @module domains/search/__tests__/components/search-song-card
 */
import { describe, expect, it } from 'vitest'
import {
  getWaveformLevels,
  getWaveformPath,
} from '@search/components/search-song-card/helpers'
import { getSongStores } from '@search/components/song-parts/helpers'
import { WAVEFORM_LEVELS } from '@search/components/search-song-card/constants'

describe('getSongStores', () => {
  it('keeps the known providers in their order, with name and url', () => {
    const stores = getSongStores([
      { provider: 'apple', url: 'https://music.apple.com/x' },
      { provider: 'spotify', url: 'https://open.spotify.com/x' },
    ])
    expect(stores.map(({ name, url }) => ({ name, url }))).toEqual([
      { name: 'Apple Music', url: 'https://music.apple.com/x' },
      { name: 'Spotify', url: 'https://open.spotify.com/x' },
    ])
  })

  it('drops providers it has no glyph for and tolerates no streams', () => {
    expect(getSongStores([{ provider: 'tidal', url: 'https://t' }])).toEqual([])
    expect(getSongStores(undefined)).toEqual([])
  })
})

describe('getWaveformLevels', () => {
  it('is deterministic per seed', () => {
    expect(getWaveformLevels('music-1', 32)).toEqual(
      getWaveformLevels('music-1', 32)
    )
  })

  it('returns the asked number of levels, each a valid height step', () => {
    const levels = getWaveformLevels('music-2', 40)
    expect(levels).toHaveLength(40)
    for (const level of levels) {
      expect(Number.isInteger(level)).toBe(true)
      expect(level).toBeGreaterThanOrEqual(0)
      expect(level).toBeLessThan(WAVEFORM_LEVELS)
    }
  })

  it('draws a different shape for a different song', () => {
    expect(getWaveformLevels('music-1', 32)).not.toEqual(
      getWaveformLevels('music-9', 32)
    )
  })
})

describe('getWaveformPath', () => {
  it('draws every bar in one path, stable for a song', () => {
    const { path, width, height } = getWaveformPath('music-1', 56)
    expect(path.match(/M/g)).toHaveLength(56)
    expect(path).toBe(getWaveformPath('music-1', 56).path)
    expect(width).toBe(56 * 4 - 2)
    expect(height).toBe(20)
  })

  it('centres each bar in the lane', () => {
    const { path } = getWaveformPath('music-2', 8)
    for (const [, y, bar] of path.matchAll(/M\d+ ([\d.]+)h2v(\d+)h-2z/g)) {
      expect(Number(y) * 2 + Number(bar)).toBe(20)
    }
  })
})
