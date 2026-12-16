import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFS } from '@player/constants'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import { sanitizeEnhance } from '@player/services/persistence/enhance-prefs'
import { sanitizePrefs } from '@player/services/persistence'

describe('enhancement prefs', () => {
  it('is off by default', () => {
    expect(DEFAULT_PREFS.enhance).toEqual(DEFAULT_FILTER_SETTINGS)
    expect(DEFAULT_PREFS.enhance.enabled).toBe(false)
    expect(sanitizePrefs({}).enhance).toEqual(DEFAULT_FILTER_SETTINGS)
  })

  it('keeps valid stored values', () => {
    const stored = {
      ...DEFAULT_FILTER_SETTINGS,
      enabled: true,
      preset: 'balanced',
      upscaler: 'anime4k-light',
      denoise: 'medium',
      output: 1080,
      showFrameTime: true,
      autoDisable: true,
    }
    expect(sanitizeEnhance(stored)).toEqual(stored)
  })

  it('falls back field by field for invalid values', () => {
    const result = sanitizeEnhance({
      enabled: 'yes',
      preset: 'turbo',
      upscaler: 'fsr1',
      deblock: 'huge',
      output: 999,
      autoDisable: 1,
    })
    expect(result.enabled).toBe(false)
    expect(result.preset).toBe(DEFAULT_FILTER_SETTINGS.preset)
    expect(result.upscaler).toBe('fsr1')
    expect(result.deblock).toBe('off')
    expect(result.output).toBe('auto')
    expect(result.autoDisable).toBe(false)
  })

  it('ignores a non-object value', () => {
    expect(sanitizeEnhance('nope')).toEqual(DEFAULT_FILTER_SETTINGS)
  })
})
