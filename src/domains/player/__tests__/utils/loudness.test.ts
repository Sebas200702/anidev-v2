/**
 * Unit tests for loudness normalisation.
 *
 * @module domains/player/__tests__/utils/loudness
 */
import {
  createRmsMeter,
  getNormalizationGain,
  readStoredGain,
  writeStoredGain,
} from '@player/utils/loudness'
import { describe, expect, it } from 'vitest'

const createStorage = () => {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  }
}

describe('createRmsMeter', () => {
  it('measures the RMS of the blocks it receives', () => {
    const meter = createRmsMeter()
    meter.add(new Float32Array([0.5, -0.5, 0.5, -0.5]))
    meter.add(new Float32Array([0.5, -0.5]))
    expect(meter.getRms()).toBeCloseTo(0.5)
    expect(meter.getSampleCount()).toBe(6)
  })

  it('is 0 without samples', () => {
    expect(createRmsMeter().getRms()).toBe(0)
  })
})

describe('getNormalizationGain', () => {
  it('boosts quiet tracks and lowers loud ones towards the target', () => {
    expect(getNormalizationGain(0.0625)).toBeCloseTo(2)
    expect(getNormalizationGain(0.25)).toBeCloseTo(0.5)
  })

  it('stays inside safe limits', () => {
    expect(getNormalizationGain(0.001)).toBe(2)
    expect(getNormalizationGain(0.9)).toBe(0.35)
  })

  it('leaves silence alone', () => {
    expect(getNormalizationGain(0)).toBe(1)
  })
})

describe('stored gain', () => {
  it('round-trips per track and ignores bad values', () => {
    const storage = createStorage()
    expect(readStoredGain(storage, 7)).toBeUndefined()
    writeStoredGain(storage, 7, 1.4)
    expect(readStoredGain(storage, 7)).toBe(1.4)
    storage.setItem('anidev:player:loudness:8', 'nope')
    expect(readStoredGain(storage, 8)).toBeUndefined()
  })

  it('does not throw without storage', () => {
    expect(readStoredGain(undefined, 7)).toBeUndefined()
    expect(() => writeStoredGain(undefined, 7, 1)).not.toThrow()
  })
})
