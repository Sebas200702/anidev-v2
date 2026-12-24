/**
 * Unit tests for loudness normalisation.
 *
 * @module domains/player/__tests__/utils/loudness
 */
import {
  createLoudnessMeter,
  getBlockPower,
  getNormalizationDb,
  LEVELS_KEY,
  MAX_STORED_LEVELS,
  powerToLufs,
  readLevel,
  writeLevel,
} from '@player/utils/loudness'
import { describe, expect, it } from 'vitest'
import { createStorage } from '@player/__tests__/helpers/storage'
import { createTone } from '@player/__tests__/helpers/tone'

const powerOf = (lufs: number) => 10 ** ((lufs + 0.691) / 10)
const NOTHING = { lufs: -20, blocks: 0 }

describe('getBlockPower', () => {
  it.each([44_100, 48_000, 96_000])(
    'measures the BS.1770 reference tone at %i Hz',
    (sampleRate) => {
      const tone = createTone(0, { sampleRate })
      expect(powerToLufs(getBlockPower([tone], sampleRate))).toBeCloseTo(-3, 1)
      expect(powerToLufs(getBlockPower([tone, tone], sampleRate))).toBeCloseTo(
        0,
        1
      )
    }
  )

  it('hears wide stereo as loud as centred sound', () => {
    const left = createTone(-20)
    const right = left.map((sample) => -sample)
    expect(getBlockPower([left, right], 48_000)).toBeCloseTo(
      getBlockPower([left, left], 48_000)
    )
  })

  it('counts deep bass less than voices', () => {
    const bass = createTone(-20, { frequency: 30 })
    const voice = createTone(-20, { frequency: 2000 })
    const [low, high] = [bass, voice].map((tone) =>
      powerToLufs(getBlockPower([tone, tone], 48_000))
    )
    expect(high - low).toBeGreaterThan(6)
  })
})

describe('createLoudnessMeter', () => {
  it('averages the blocks and ignores silence and quiet passages', () => {
    const meter = createLoudnessMeter(NOTHING)
    for (let index = 0; index < 50; index += 1) {
      meter.add(powerOf(-16))
      meter.add(powerOf(-45))
      meter.add(0)
    }
    expect(meter.getLufs()).toBeCloseTo(-16, 0)
    expect(meter.getBlocks()).toBe(100)
  })

  it('starts at the expected level and moves away from it slowly', () => {
    const meter = createLoudnessMeter({ lufs: -16, blocks: 600 })
    expect(meter.getLufs()).toBeCloseTo(-16)
    for (let index = 0; index < 25; index += 1) meter.add(powerOf(-35))
    expect(meter.getLufs()).toBeGreaterThan(-17)
    for (let index = 0; index < 6000; index += 1) meter.add(powerOf(-22))
    expect(meter.getLufs()).toBeLessThan(-21)
  })
})

describe('getNormalizationDb', () => {
  it('brings everything to -18 LUFS, within limits', () => {
    expect(getNormalizationDb(-16)).toBe(-2)
    expect(getNormalizationDb(-25)).toBe(7)
    expect(getNormalizationDb(-50)).toBe(16)
    expect(getNormalizationDb(0)).toBe(-12)
    expect(getNormalizationDb(Number.NEGATIVE_INFINITY)).toBe(0)
  })
})

describe('stored levels', () => {
  it('round-trips a level and ignores bad values', () => {
    const storage = createStorage()
    expect(readLevel(storage, 'music:7')).toBeUndefined()
    writeLevel(storage, 'music:7', { lufs: -16.123, blocks: 225 })
    expect(readLevel(storage, 'music:7')).toEqual({ lufs: -16.12, blocks: 225 })
    for (const bad of ['nope', '[]', '{"music:7":["x",1]}', 'null']) {
      storage.setItem(LEVELS_KEY, bad)
      expect(readLevel(storage, 'music:7')).toBeUndefined()
    }
  })

  it('keeps the newest levels only', () => {
    const storage = createStorage()
    for (let id = 0; id <= MAX_STORED_LEVELS; id += 1)
      writeLevel(storage, `music:${id}`, { lufs: -16, blocks: 30 })
    expect(readLevel(storage, 'music:0')).toBeUndefined()
    expect(readLevel(storage, 'music:1')).toBeDefined()
  })

  it('does not throw without storage', () => {
    expect(readLevel(undefined, 'music:7')).toBeUndefined()
    expect(() =>
      writeLevel(undefined, 'music:7', { lufs: -16, blocks: 1 })
    ).not.toThrow()
  })
})
