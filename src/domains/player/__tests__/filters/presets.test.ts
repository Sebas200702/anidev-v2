import { describe, expect, it } from 'vitest'
import { detectCapabilities } from '@player/filters/capabilities'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import { resolveSettings } from '@player/filters/presets'

const caps = detectCapabilities({ webgpu: false, webgl2: true })

describe('resolveSettings', () => {
  it('is off by default', () => {
    expect(DEFAULT_FILTER_SETTINGS.enabled).toBe(false)
    expect(DEFAULT_FILTER_SETTINGS.upscaler).toBe('off')
  })

  it('applies the preset values over the stored ones', () => {
    const resolved = resolveSettings(
      { ...DEFAULT_FILTER_SETTINGS, enabled: true, preset: 'balanced' },
      caps
    )
    expect(resolved.upscaler).toBe('fsr1')
    expect(resolved.deband).not.toBe('off')
  })

  it('keeps hand-tuned values for the custom preset', () => {
    const resolved = resolveSettings(
      {
        ...DEFAULT_FILTER_SETTINGS,
        enabled: true,
        preset: 'custom',
        upscaler: 'cas',
        deband: 'strong',
      },
      caps
    )
    expect(resolved.upscaler).toBe('cas')
    expect(resolved.deband).toBe('strong')
  })

  it('downgrades an unavailable upscaler to the best available one', () => {
    const resolved = resolveSettings(
      { ...DEFAULT_FILTER_SETTINGS, enabled: true, preset: 'max' },
      caps
    )
    expect(resolved.upscaler).toBe('fsr1')
  })

  it('never keeps the experimental upscaler', () => {
    const resolved = resolveSettings(
      { ...DEFAULT_FILTER_SETTINGS, enabled: true, upscaler: 'real-cugan' },
      caps
    )
    expect(resolved.upscaler).toBe('fsr1')
  })

  it('turns everything off when the device is unsupported', () => {
    const none = detectCapabilities({ webgpu: false, webgl2: false })
    const resolved = resolveSettings(
      { ...DEFAULT_FILTER_SETTINGS, enabled: true, preset: 'balanced' },
      none
    )
    expect(resolved.enabled).toBe(false)
  })

  it('drops temporal denoise while it is not available', () => {
    const resolved = resolveSettings(
      { ...DEFAULT_FILTER_SETTINGS, enabled: true, temporalDenoise: true },
      caps
    )
    expect(resolved.temporalDenoise).toBe(false)
  })
})
