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
      { ...DEFAULT_FILTER_SETTINGS, enabled: true, preset: 'medium' },
      caps
    )
    expect(resolved.upscaler).toBe('anime4k-light')
    expect(resolved.deband).toBeGreaterThan(0)
  })

  it('keeps hand-tuned values for the custom preset', () => {
    const resolved = resolveSettings(
      {
        ...DEFAULT_FILTER_SETTINGS,
        enabled: true,
        preset: 'custom',
        upscaler: 'cas',
        deband: 90,
      },
      caps
    )
    expect(resolved.upscaler).toBe('cas')
    expect(resolved.deband).toBe(90)
  })

  it('uses Anime4K Quality for the ultra preset', () => {
    const resolved = resolveSettings(
      { ...DEFAULT_FILTER_SETTINGS, enabled: true, preset: 'ultra' },
      caps
    )
    expect(resolved.upscaler).toBe('anime4k-quality')
  })

  it('downgrades to FSR 1.0 when Anime4K is unavailable', () => {
    const noAnime4k = {
      ...caps,
      upscalers: {
        ...caps.upscalers,
        'anime4k-light': { available: false, reason: 'remote-playback' },
        'anime4k-quality': { available: false, reason: 'remote-playback' },
      },
    } as typeof caps
    const resolved = resolveSettings(
      { ...DEFAULT_FILTER_SETTINGS, enabled: true, preset: 'ultra' },
      noAnime4k
    )
    expect(resolved.upscaler).toBe('fsr1')
  })

  it('never keeps the experimental upscaler, falling to the best implemented one', () => {
    const resolved = resolveSettings(
      { ...DEFAULT_FILTER_SETTINGS, enabled: true, upscaler: 'real-cugan' },
      caps
    )
    expect(resolved.upscaler).toBe('anime4k-quality')
  })

  it('turns everything off when the device is unsupported', () => {
    const none = detectCapabilities({ webgpu: false, webgl2: false })
    const resolved = resolveSettings(
      { ...DEFAULT_FILTER_SETTINGS, enabled: true, preset: 'medium' },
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
