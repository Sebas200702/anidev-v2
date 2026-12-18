import { describe, expect, it } from 'vitest'
import { isAnime4kPass } from '@player/filters/anime4k'
import {
  DEFAULT_FILTER_SETTINGS,
  UPSCALER_TUNING,
} from '@player/filters/constants'
import { buildPasses } from '@player/filters/pipeline'
import { createStillCache } from '@player/filters/still-cache'
import { enhanceStill } from '@player/filters/still'
import type { FilterBackend, FilterSettings, Pass } from '@player/filters/types'
import { fragmentSource } from '@player/filters/webgl/shaders'
import { wgslSource } from '@player/filters/webgpu/shaders'

/** Settings as the UI builds them: an upscaler brings its stages. */
const on = (patch: Partial<FilterSettings>): FilterSettings => ({
  ...DEFAULT_FILTER_SETTINGS,
  enabled: true,
  ...UPSCALER_TUNING[patch.upscaler ?? 'off'],
  ...patch,
})

describe('shader coverage of the passes the pipeline builds', () => {
  it.each(['cas', 'fsr1'] as const)(
    'has a shader on both backends for %s',
    (upscaler) => {
      const passes = buildPasses(
        on({ upscaler, deband: 35, lineSmooth: 35, sharpen: 35 })
      )
      for (const pass of passes) {
        if (isAnime4kPass(pass.id)) continue
        expect(fragmentSource(pass.id), pass.id).not.toBeNull()
        expect(wgslSource(pass.id), pass.id).not.toBeNull()
      }
    }
  )

  it('has the fit pass on both backends', () => {
    expect(fragmentSource('fit')).not.toBeNull()
    expect(wgslSource('fit')).not.toBeNull()
  })

  it('leaves the Anime4K passes to the shader graph, not to the fixed bodies', () => {
    expect(fragmentSource('anime4k-restore-s')).toBeNull()
    expect(wgslSource('anime4k-upscale-m')).toBeNull()
  })
})

describe('FSR 1.0 RCAS follows the AMD limiter', () => {
  it.each([
    ['webgl', fragmentSource('rcas')],
    ['webgpu', wgslSource('rcas')],
  ])('%s uses the centre pixel in the limiter and the AMD limit', (_, text) => {
    expect(text).toContain('min(mn4, e)')
    expect(text).toContain('max(mx4, e)')
    expect(text).toContain('0.1875')
    expect(text).toContain('exp2(-stops)')
  })

  it('keeps the AMD MIT notice next to EASU and RCAS', async () => {
    const { readFileSync } = await import('node:fs')
    for (const dir of ['webgl', 'webgpu']) {
      for (const file of ['easu', 'sharpen']) {
        const text = readFileSync(
          `src/domains/player/filters/${dir}/shaders/${file}.ts`,
          'utf8'
        )
        expect(text).toContain('Advanced Micro Devices')
        expect(text).toContain('MIT License')
      }
    }
  })
})

describe('still-image mode with Anime4K', () => {
  it('runs the Anime4K passes for a manga page', async () => {
    const seen: (readonly Pass[])[] = []
    const backend = {
      kind: 'webgl2',
      canvas: {} as HTMLCanvasElement,
      configure: (passes: readonly Pass[]) => seen.push(passes),
      render: () => undefined,
      dispose: () => undefined,
    } satisfies FilterBackend
    const result = await enhanceStill({
      backend,
      image: { naturalWidth: 800, naturalHeight: 1200 } as HTMLImageElement,
      pageKey: 'p1',
      settings: on({ upscaler: 'anime4k-quality' }),
      cache: createStillCache<number>(),
      snapshot: async () => 1,
      container: { width: 400, height: 600 },
      dpr: 2,
    })
    expect(result).toBe(1)
    expect(seen[0].map((pass) => pass.id)).toEqual([
      'anime4k-restore-m',
      'anime4k-upscale-m',
      'anime4k-restore-s',
      'fit',
    ])
  })
})
