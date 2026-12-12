import {
  mergeQualityOptions,
  resolveQuality,
} from '@player/engines/episode/quality'
import { describe, expect, it } from 'vitest'

const options = mergeQualityOptions([360, 720, 1080, 720])

describe('quality options', () => {
  it('dedupes levels, highest first', () => {
    expect(options.map((o) => o.height)).toEqual([1080, 720, 360])
  })

  it('adds alternative sources only for heights the manifest lacks', () => {
    const merged = mergeQualityOptions(
      [720],
      [
        { sourceId: 7, height: 1080 },
        { sourceId: 8, height: 720 },
      ]
    )
    expect(merged).toEqual([{ height: 1080, sourceId: 7 }, { height: 720 }])
  })
})

describe('quality preference', () => {
  const pref = (mode: 'auto' | 'max' | 'fixed', height = 720) => ({
    mode,
    height,
  })

  it('auto leaves the choice to ABR', () => {
    expect(resolveQuality(pref('auto'), options)).toBe('auto')
    expect(resolveQuality(pref('max'), [])).toBe('auto')
  })

  it('max takes the highest option', () => {
    expect(resolveQuality(pref('max'), options)).toEqual({ height: 1080 })
  })

  it('fixed takes the same height, else the nearest below, else above', () => {
    expect(resolveQuality(pref('fixed', 720), options)).toEqual({ height: 720 })
    expect(resolveQuality(pref('fixed', 900), options)).toEqual({ height: 720 })
    expect(resolveQuality(pref('fixed', 240), options)).toEqual({ height: 360 })
  })
})
