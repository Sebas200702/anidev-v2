import { describe, expect, it } from 'vitest'
import {
  DEFAULT_FILTER_SETTINGS,
  UPSCALER_TUNING,
} from '@player/filters/constants'
import { buildPasses, passesKey } from '@player/filters/pipeline'
import type { FilterSettings } from '@player/filters/types'

/** Settings as the UI builds them: an upscaler brings its stages. */
const on = (patch: Partial<FilterSettings>): FilterSettings => ({
  ...DEFAULT_FILTER_SETTINGS,
  enabled: true,
  ...UPSCALER_TUNING[patch.upscaler ?? 'off'],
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
          deblock: 35,
          denoise: 65,
          deband: 35,
          upscaler: 'anime4k-light',
          sharpen: 35,
        })
      )
    ).toEqual([
      'deblock',
      'denoise',
      'deband',
      'anime4k-restore-s',
      'anime4k-upscale-s',
      'fit',
      'rcas',
    ])
  })

  it('keeps cleanup before deband and the upscaler', () => {
    expect(
      ids(
        on({
          deblock: 35,
          denoise: 35,
          deband: 35,
          upscaler: 'fsr1',
        })
      )
    ).toEqual([
      'deblock',
      'denoise',
      'deband',
      'anime4k-restore-s',
      'easu',
      'rcas',
    ])
  })

  it('uses RCAS as the sharpen stage of FSR, no extra pass', () => {
    expect(ids(on({ upscaler: 'fsr1', sharpen: 100 }))).toEqual([
      'anime4k-restore-s',
      'easu',
      'rcas',
    ])
  })

  it('uses CAS as both upscaler and sharpen stage', () => {
    expect(ids(on({ upscaler: 'cas', sharpen: 35 }))).toEqual(['cas'])
  })

  it('sharpens alone when there is no upscaler', () => {
    expect(ids(on({ sharpen: 65 }))).toEqual(['sharpen'])
  })

  it('keeps every chosen cleanup when Anime4K Restore runs', () => {
    expect(
      ids(on({ upscaler: 'anime4k-quality', deblock: 35, denoise: 35 }))
    ).toEqual([
      'deblock',
      'denoise',
      'anime4k-restore-m',
      'anime4k-upscale-m',
      'anime4k-restore-s',
      'fit',
    ])
  })

  it('runs Light restore at source scale, its x2 at double and the fit at output', () => {
    const passes = buildPasses(on({ upscaler: 'anime4k-light', sharpen: 35 }))
    expect(passes.map((pass) => [pass.id, pass.scale])).toEqual([
      ['anime4k-restore-s', 'source'],
      ['anime4k-upscale-s', 'double'],
      ['fit', 'output'],
      ['rcas', 'output'],
    ])
  })

  it.each([
    ['anime4k-quality', 'anime4k-upscale-m', 'double'],
    ['fsr1', 'easu', 'output'],
  ] as const)(
    'smooths the lines right after %s draws them',
    (upscaler, after, scale) => {
      const passes = buildPasses(on({ upscaler, lineSmooth: 100 }))
      const at = passes.findIndex((pass) => pass.id === 'line-smooth')
      expect(passes[at - 1].id).toBe(after)
      expect(passes[at]).toEqual({ id: 'line-smooth', strength: 1, scale })
    }
  )

  it('lets the viewer drop or enlarge each network', () => {
    const base = on({ upscaler: 'anime4k-light' })
    expect(ids({ ...base, lineRestore: 'off' })).toEqual([
      'anime4k-upscale-s',
      'fit',
    ])
    const full = buildPasses({
      ...base,
      secondRestore: 'quality',
      secondRestoreHd: true,
      upscaleTwice: true,
    })
    expect(full.map((pass) => [pass.id, pass.scale, pass.sdOnly])).toEqual([
      ['anime4k-restore-s', 'source', undefined],
      ['anime4k-upscale-s', 'double', undefined],
      ['anime4k-restore-m', 'double', undefined],
      ['anime4k-upscale-s', 'quad', undefined],
      ['fit', 'output', undefined],
    ])
  })

  it('swaps every restore for its soft version', () => {
    const soft = on({
      upscaler: 'anime4k-quality',
      secondRestore: 'light',
      softLines: true,
    })
    expect(ids(soft)).toEqual([
      'anime4k-restore-soft-m',
      'anime4k-upscale-m',
      'anime4k-restore-soft-s',
      'fit',
    ])
  })

  it('smooths the lines without an upscaler', () => {
    expect(ids(on({ lineSmooth: 35 }))).toEqual(['line-smooth'])
  })

  it('puts deband before the Quality restore', () => {
    expect(ids(on({ upscaler: 'anime4k-quality', deband: 35 }))).toEqual([
      'deband',
      'anime4k-restore-m',
      'anime4k-upscale-m',
      'anime4k-restore-s',
      'fit',
    ])
  })

  it('renders cleanup at source scale and the upscaler at output scale', () => {
    const passes = buildPasses(on({ deband: 35, upscaler: 'fsr1' }))
    expect(passes.map((pass) => pass.scale)).toEqual([
      'source',
      'source',
      'output',
      'output',
    ])
  })
})

describe('passesKey', () => {
  it('differs when the pass list or size differs', () => {
    const a = buildPasses(on({ deband: 35 }))
    const b = buildPasses(on({ deband: 100 }))
    const size = { width: 100, height: 50 }
    expect(passesKey(a, size)).not.toBe(passesKey(b, size))
    expect(passesKey(a, size)).not.toBe(
      passesKey(a, { width: 200, height: 50 })
    )
    expect(passesKey(a, size)).toBe(passesKey([...a], { ...size }))
  })
})
