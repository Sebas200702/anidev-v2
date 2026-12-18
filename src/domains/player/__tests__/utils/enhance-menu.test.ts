import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import {
  applyRemotePlayback,
  detectCapabilities,
} from '@player/filters/capabilities'
import {
  applyEnhanceChoice,
  applyPanelChange,
  bannerStateOf,
  buildEnhanceMenu,
  enhanceTicketValue,
} from '@player/utils/enhance-menu'

const caps = detectCapabilities({ webgpu: false, webgl2: true })
const off = DEFAULT_FILTER_SETTINGS
const on = { ...off, enabled: true, upscaler: 'anime4k-light' as const }

describe('enhanceTicketValue', () => {
  it('reads Off while off and the filter name while on', () => {
    expect(enhanceTicketValue(off)).toBe('Off')
    expect(enhanceTicketValue(on)).toBe('Anime4K')
    expect(enhanceTicketValue({ ...on, upscaler: 'cas' })).toBe('CAS')
  })

  it('falls back to the preset name when no upscaler runs', () => {
    expect(enhanceTicketValue({ ...on, upscaler: 'off' })).toBe('Custom')
  })

  it('shows the preset name for a preset', () => {
    expect(enhanceTicketValue({ ...on, preset: 'performance' })).toBe(
      'Performance'
    )
  })
})

describe('applyEnhanceChoice', () => {
  it('turns off without losing the tuned options', () => {
    expect(applyEnhanceChoice(on, { kind: 'off' })).toEqual({
      ...on,
      enabled: false,
    })
  })

  it('selects a preset and enables', () => {
    const next = applyEnhanceChoice(off, { kind: 'preset', preset: 'medium' })
    expect(next).toMatchObject({ enabled: true, preset: 'medium' })
  })

  it('a filter keeps the preset values it replaces and goes custom', () => {
    const next = applyEnhanceChoice(
      { ...off, enabled: true, preset: 'medium' },
      { kind: 'filter', upscaler: 'cas' }
    )
    expect(next).toMatchObject({
      preset: 'custom',
      upscaler: 'cas',
      deband: 65,
      lineSmooth: 65,
      output: 1080,
    })
  })
})

describe('buildEnhanceMenu', () => {
  it('checks the active row', () => {
    const menu = buildEnhanceMenu({ settings: on, caps, sourceHeight: 1080 })
    expect(menu.offChecked).toBe(false)
    expect(menu.filters.find((row) => row.isChecked)?.id).toBe('anime4k-light')
    expect(menu.presets.map((row) => row.label)).toEqual([
      'Performance',
      'Medium',
      'High quality',
      'Ultra quality',
      'Ultra+ quality',
    ])
  })

  it('hints when the source is low resolution', () => {
    const menu = buildEnhanceMenu({ settings: off, caps, sourceHeight: 720 })
    expect(menu.hint).toBe(
      'This video is 720p; you can enhance it on your device.'
    )
    expect(
      buildEnhanceMenu({ settings: off, caps, sourceHeight: 1080 }).hint
    ).toBeUndefined()
  })

  it('disables everything with a reason on an unsupported device', () => {
    const none = detectCapabilities({ webgpu: false, webgl2: false })
    const menu = buildEnhanceMenu({
      settings: off,
      caps: none,
      sourceHeight: 0,
    })
    expect(menu.presets.every((row) => row.reason)).toBe(true)
    expect(menu.filters.every((row) => row.isDisabled)).toBe(true)
    expect(menu.offChecked).toBe(true)
  })

  it('does not offer filters before the device is checked', () => {
    const menu = buildEnhanceMenu({
      settings: off,
      caps: null,
      sourceHeight: 0,
    })
    expect(menu.filters.every((row) => row.isDisabled)).toBe(true)
  })
})

describe('applyPanelChange', () => {
  it('tuning an option goes custom, keeps the preset values and enables', () => {
    const next = applyPanelChange({ ...off, preset: 'ultra' }, { denoise: 80 })
    expect(next).toMatchObject({
      enabled: true,
      preset: 'custom',
      denoise: 80,
      upscaler: 'anime4k-quality',
      output: 2160,
    })
  })

  it('a new upscaler brings the stages it needs', () => {
    const next = applyPanelChange(off, { upscaler: 'fsr1' })
    expect(next).toMatchObject({ lineRestore: 'light', sharpen: 35 })
    expect(applyPanelChange(next, { lineRestore: 'off' })).toMatchObject({
      upscaler: 'fsr1',
      lineRestore: 'off',
      sharpen: 35,
    })
  })

  it('a preset keeps its name', () => {
    expect(
      applyPanelChange({ ...off, preset: 'custom' }, { preset: 'performance' })
    ).toMatchObject({ enabled: true, preset: 'performance' })
  })
})

describe('bannerStateOf', () => {
  it('reports checking, ready, unsupported and remote', () => {
    expect(bannerStateOf(null)).toBe('checking')
    expect(bannerStateOf(caps)).toBe('ready')
    expect(
      bannerStateOf(detectCapabilities({ webgpu: false, webgl2: false }))
    ).toBe('unsupported')
    expect(bannerStateOf(applyRemotePlayback(caps, true))).toBe('remote')
  })
})
