import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import { buildPasses, passesKey } from '@player/filters/pipeline'
import type { FilterSettings } from '@player/filters/types'

const on = (patch: Partial<FilterSettings>): FilterSettings => ({
  ...DEFAULT_FILTER_SETTINGS,
  enabled: true,
  ...patch,
})
const ids = (settings: FilterSettings) =>
  buildPasses(settings).map((pass) => pass.id)

describe('buildPasses', () => {
  it('returns no passes when disabled or all options are off', () => {
    expect(ids({ ...on({ upscaler: 'fsr1' }), enabled: false })).toEqual([])
    expect(ids(on({}))).toEqual([])
  })

  it('cleans, debands, upscales then sharpens, in that order', () => {
    expect(
      ids(
        on({
          deblock: 'soft',
          denoise: 'medium',
          deband: 'soft',
          upscaler: 'anime4k-light',
          sharpen: 'soft',
        })
      )
    ).toEqual([
      'deband',
      'anime4k-restore-s',
      'anime4k-upscale-s',
      'fit',
      'sharpen',
    ])
  })

  it('keeps cleanup before deband and the upscaler', () => {
    expect(
      ids(
        on({
          deblock: 'soft',
          denoise: 'soft',
          deband: 'soft',
          upscaler: 'fsr1',
        })
      )
    ).toEqual(['deblock', 'denoise', 'deband', 'easu', 'rcas'])
  })

  it('uses RCAS as the sharpen stage of FSR, no extra pass', () => {
    expect(ids(on({ upscaler: 'fsr1', sharpen: 'strong' }))).toEqual([
      'easu',
      'rcas',
    ])
  })

  it('uses CAS as both upscaler and sharpen stage', () => {
    expect(ids(on({ upscaler: 'cas', sharpen: 'soft' }))).toEqual(['cas'])
  })

  it('sharpens alone when there is no upscaler', () => {
    expect(ids(on({ sharpen: 'medium' }))).toEqual(['sharpen'])
  })

  it('disables the own denoise when Anime4K Restore runs', () => {
    expect(
      ids(on({ upscaler: 'anime4k-quality', deblock: 'soft', denoise: 'soft' }))
    ).toEqual(['anime4k-restore-m', 'anime4k-upscale-m', 'fit'])
  })

  it('runs Light restore at source scale, its x2 at double and the fit at output', () => {
    const passes = buildPasses(
      on({ upscaler: 'anime4k-light', sharpen: 'soft' })
    )
    expect(passes.map((pass) => [pass.id, pass.scale])).toEqual([
      ['anime4k-restore-s', 'source'],
      ['anime4k-upscale-s', 'double'],
      ['fit', 'output'],
      ['sharpen', 'output'],
    ])
  })

  it('puts deband before the Quality restore', () => {
    expect(ids(on({ upscaler: 'anime4k-quality', deband: 'soft' }))).toEqual([
      'deband',
      'anime4k-restore-m',
      'anime4k-upscale-m',
      'fit',
    ])
  })

  it('renders cleanup at source scale and the upscaler at output scale', () => {
    const passes = buildPasses(on({ deband: 'soft', upscaler: 'fsr1' }))
    expect(passes.map((pass) => pass.scale)).toEqual([
      'source',
      'output',
      'output',
    ])
  })
})

describe('passesKey', () => {
  it('differs when the pass list or size differs', () => {
    const a = buildPasses(on({ deband: 'soft' }))
    const b = buildPasses(on({ deband: 'strong' }))
    const size = { width: 100, height: 50 }
    expect(passesKey(a, size)).not.toBe(passesKey(b, size))
    expect(passesKey(a, size)).not.toBe(
      passesKey(a, { width: 200, height: 50 })
    )
    expect(passesKey(a, size)).toBe(passesKey([...a], { ...size }))
  })
})
