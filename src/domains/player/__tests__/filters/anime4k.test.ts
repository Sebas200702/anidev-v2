import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import { buildPasses } from '@player/filters/pipeline'
import { createStillCache } from '@player/filters/still-cache'
import { enhanceStill } from '@player/filters/still'
import type { FilterBackend, FilterSettings, Pass } from '@player/filters/types'
import { fragmentSource } from '@player/filters/webgl/shaders'
import { wgslSource } from '@player/filters/webgpu/shaders'

const on = (patch: Partial<FilterSettings>): FilterSettings => ({
  ...DEFAULT_FILTER_SETTINGS,
  enabled: true,
  ...patch,
})

describe('Anime4K shader coverage', () => {
  const upscalers = ['anime4k-light', 'anime4k-quality'] as const

  it.each(upscalers)('has a shader on both backends for %s', (upscaler) => {
    const passes = buildPasses(
      on({ upscaler, deband: 'soft', sharpen: 'soft', denoise: 'soft' })
    )
    expect(passes.length).toBeGreaterThan(2)
    for (const pass of passes) {
      expect(fragmentSource(pass.id), pass.id).not.toBeNull()
      expect(wgslSource(pass.id), pass.id).not.toBeNull()
    }
  })

  it('keeps the MIT notice of Anime4K in both shader files', async () => {
    const { readFileSync } = await import('node:fs')
    for (const dir of ['webgl', 'webgpu']) {
      const text = readFileSync(
        `src/domains/player/filters/${dir}/shaders/anime4k.ts`,
        'utf8'
      )
      expect(text).toContain('bloc97')
      expect(text).toContain('MIT License')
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
      'anime4k-restore-quality',
      'anime4k-upscale-quality',
    ])
  })
})
