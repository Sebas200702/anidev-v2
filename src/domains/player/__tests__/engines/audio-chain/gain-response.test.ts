import { DEFAULT_AUDIO } from '@player/default-extras'
import { PRESET_BANDS } from '@player/engines/audio-chain/bands'
import {
  dbToGain,
  getEmbedScale,
  getKindGain,
  percentToGain,
} from '@player/engines/audio-chain/gain'
import { getResponse } from '@player/engines/audio-chain/response'
import { describe, expect, it } from 'vitest'

const volumes = (general: number, kind: number) => ({
  ...DEFAULT_AUDIO,
  volume: { ...DEFAULT_AUDIO.volume, general, music: kind, trailer: kind },
})

describe('gain maths', () => {
  it('turns percent into gain, clamped to 0-1.5', () => {
    expect(percentToGain(100)).toBe(1)
    expect(percentToGain(150)).toBe(1.5)
    expect(percentToGain(400)).toBe(1.5)
    expect(percentToGain(-20)).toBe(0)
  })

  it('multiplies the general volume by the one of the kind', () => {
    expect(getKindGain(volumes(50, 80), 'music')).toBeCloseTo(0.4)
    expect(getKindGain(volumes(150, 150), 'music')).toBeCloseTo(2.25)
  })

  it('turns dB into gain', () => {
    expect(dbToGain(0)).toBe(1)
    expect(dbToGain(6)).toBeCloseTo(1.995, 2)
  })

  it('never lets a trailer go over its full volume', () => {
    expect(getEmbedScale(volumes(100, 100))).toBe(1)
    expect(getEmbedScale(volumes(150, 150))).toBe(1)
    expect(getEmbedScale(volumes(50, 80))).toBeCloseTo(0.4)
  })
})

describe('getResponse', () => {
  it('is flat at 0 dB for the flat profile', () => {
    for (const db of getResponse(DEFAULT_AUDIO, 16))
      expect(db).toBeCloseTo(0, 5)
  })

  it('adds the preamp everywhere', () => {
    for (const db of getResponse({ ...DEFAULT_AUDIO, preamp: 3 }, 8)) {
      expect(db).toBeCloseTo(3, 5)
    }
  })

  it('lifts the lows for bass and the highs for treble', () => {
    const bass = getResponse({ ...DEFAULT_AUDIO, bands: PRESET_BANDS.bass }, 32)
    expect(bass[0]).toBeGreaterThan(3)
    expect(Math.abs(bass.at(-1) ?? 99)).toBeLessThan(1)
    const treble = getResponse(
      { ...DEFAULT_AUDIO, bands: PRESET_BANDS.treble },
      32
    )
    expect(treble.at(-1)).toBeGreaterThan(3)
    expect(Math.abs(treble[0] ?? 99)).toBeLessThan(1)
  })

  it('peaks around the band that was raised', () => {
    const bands = { ...DEFAULT_AUDIO.bands, f1k: 12 }
    const response = getResponse({ ...DEFAULT_AUDIO, bands }, 64)
    const top = response.indexOf(Math.max(...response))
    const frequency = 20 * 1000 ** (top / 63)
    expect(frequency).toBeGreaterThan(700)
    expect(frequency).toBeLessThan(1400)
  })

  it('raises the voice range with the dialogue boost', () => {
    const plain = getResponse(DEFAULT_AUDIO, 64)
    const boosted = getResponse({ ...DEFAULT_AUDIO, isDialogueBoost: true }, 64)
    expect(Math.max(...boosted)).toBeGreaterThan(Math.max(...plain) + 2)
  })
})
