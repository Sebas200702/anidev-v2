import { DEFAULT_AUDIO } from '@player/default-extras'
import {
  applyProfile,
  BAND_KEYS,
  editBand,
  getProfileBands,
  PRESET_BANDS,
} from '@player/engines/audio-chain/bands'
import { describe, expect, it } from 'vitest'

describe('presets', () => {
  it('give every preset the ten bands inside the range', () => {
    for (const bands of Object.values(PRESET_BANDS)) {
      expect(Object.keys(bands)).toEqual(BAND_KEYS)
      for (const gain of Object.values(bands))
        expect(Math.abs(gain)).toBeLessThanOrEqual(12)
    }
  })

  it('flat is zero everywhere, bass lifts the lows and treble the highs', () => {
    expect(Object.values(PRESET_BANDS.flat).every((gain) => gain === 0)).toBe(
      true
    )
    expect(PRESET_BANDS.bass.f31).toBeGreaterThan(0)
    expect(PRESET_BANDS.bass.f16k).toBe(0)
    expect(PRESET_BANDS.treble.f16k).toBeGreaterThan(0)
    expect(PRESET_BANDS.treble.f31).toBe(0)
  })
})

describe('getProfileBands', () => {
  it('is the preset, or the custom bands for custom', () => {
    const custom = { ...DEFAULT_AUDIO.custom, f1k: 5 }
    expect(getProfileBands('bass', custom)).toBe(PRESET_BANDS.bass)
    expect(getProfileBands('custom', custom)).toBe(custom)
  })
})

describe('applyProfile', () => {
  it('sets the bands of the preset and keeps the custom ones', () => {
    const custom = { ...DEFAULT_AUDIO.custom, f1k: 5 }
    const next = applyProfile({ ...DEFAULT_AUDIO, custom }, 'vocals')
    expect(next.profile).toBe('vocals')
    expect(next.bands).toEqual(PRESET_BANDS.vocals)
    expect(next.custom).toBe(custom)
  })

  it('comes back to the custom bands', () => {
    const custom = { ...DEFAULT_AUDIO.custom, f1k: 5 }
    const next = applyProfile(
      { ...DEFAULT_AUDIO, profile: 'bass', bands: PRESET_BANDS.bass, custom },
      'custom'
    )
    expect(next.bands).toEqual(custom)
  })
})

describe('editBand', () => {
  it('switches to custom, starting from the bands that were shown', () => {
    const shown = {
      ...DEFAULT_AUDIO,
      profile: 'bass' as const,
      bands: PRESET_BANDS.bass,
    }
    const next = editBand(shown, 'f1k', -4)
    expect(next.profile).toBe('custom')
    expect(next.bands).toEqual({ ...PRESET_BANDS.bass, f1k: -4 })
    expect(next.custom).toEqual(next.bands)
  })

  it('does not change the audio it was given', () => {
    editBand(DEFAULT_AUDIO, 'f62', 3)
    expect(DEFAULT_AUDIO.bands.f62).toBe(0)
  })
})
