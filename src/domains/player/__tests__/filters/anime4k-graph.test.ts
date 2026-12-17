import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  ANIME4K_PASS_IDS,
  ANIME4K_SOURCE,
  buildGraph,
  hookToGlsl,
  hookToWgsl,
  loadHooks,
  parseHooks,
  UPSCALE_MIN_RATIO,
} from '@player/filters/anime4k'

const FILES = {
  'anime4k-restore-s': 'Anime4K_Restore_CNN_S.glsl',
  'anime4k-upscale-s': 'Anime4K_Upscale_CNN_x2_S.glsl',
  'anime4k-restore-m': 'Anime4K_Restore_CNN_M.glsl',
  'anime4k-upscale-m': 'Anime4K_Upscale_CNN_x2_M.glsl',
  'anime4k-restore-soft-s': 'Anime4K_Restore_CNN_Soft_S.glsl',
  'anime4k-restore-soft-m': 'Anime4K_Restore_CNN_Soft_M.glsl',
} as const

const read = (id: keyof typeof FILES) =>
  readFileSync(`src/domains/player/filters/anime4k/vendor/${FILES[id]}`, 'utf8')
const hooksOf = (id: keyof typeof FILES) => parseHooks(read(id))

const src = { width: 1280, height: 720 }
const out = { width: 1920, height: 1080 }

describe('vendored Anime4K shaders', () => {
  it.each(ANIME4K_PASS_IDS)('%s keeps the MIT notice and its source', (id) => {
    const text = read(id)
    expect(text).toContain('MIT License')
    expect(text).toContain('bloc97')
    expect(ANIME4K_SOURCE.files[id]).toContain(FILES[id])
  })

  it('loads and parses a shader lazily through the loader', async () => {
    const load = async (id: keyof typeof FILES) => read(id)
    const hooks = await loadHooks('anime4k-restore-s', {
      'anime4k-restore-s': () => load('anime4k-restore-s'),
      'anime4k-upscale-s': () => load('anime4k-upscale-s'),
      'anime4k-restore-m': () => load('anime4k-restore-m'),
      'anime4k-upscale-m': () => load('anime4k-upscale-m'),
      'anime4k-restore-soft-s': () => load('anime4k-restore-soft-s'),
      'anime4k-restore-soft-m': () => load('anime4k-restore-soft-m'),
    })
    expect(hooks).toHaveLength(4)
  })
})

describe('default shader loader', () => {
  it.each([
    ['anime4k-restore-s', 4],
    ['anime4k-upscale-m', 9],
  ] as const)(
    'imports the vendored text of %s as a chunk',
    async (id, count) => {
      expect(await loadHooks(id)).toHaveLength(count)
    }
  )
})

describe('buildGraph', () => {
  it.each([
    ['anime4k-restore-s', 4],
    ['anime4k-restore-m', 8],
    ['anime4k-restore-soft-s', 4],
    ['anime4k-restore-soft-m', 8],
    ['anime4k-upscale-s', 5],
    ['anime4k-upscale-m', 9],
  ] as const)('%s has %i passes in file order', (id, count) => {
    const graph = buildGraph(hooksOf(id), src, out)
    expect(graph?.steps).toHaveLength(count)
    // Each step reads only textures that already exist.
    for (const step of graph?.steps ?? []) {
      for (const input of step.inputs) {
        expect(input.texture).toBeLessThan(step.output)
      }
    }
  })

  it('restore keeps the source size and reads MAIN plus every conv layer last', () => {
    const graph = buildGraph(hooksOf('anime4k-restore-m'), src, out)
    const last = graph?.steps.at(-1)
    expect(last?.inputs.map((i) => i.name)).toEqual([
      'MAIN',
      'conv2d_tf',
      'conv2d_1_tf',
      'conv2d_2_tf',
      'conv2d_3_tf',
      'conv2d_4_tf',
      'conv2d_5_tf',
      'conv2d_6_tf',
    ])
    expect(last).toMatchObject({ ...src, inputs: expect.any(Array) })
    expect(graph?.final).toBe(last?.output)
  })

  it('upscale convolves at source size and writes 2x in the last pass', () => {
    const graph = buildGraph(hooksOf('anime4k-upscale-s'), src, out)
    const sizes = graph?.steps.map((s) => `${s.width}x${s.height}`)
    expect(sizes).toEqual([
      '1280x720',
      '1280x720',
      '1280x720',
      '1280x720',
      '2560x1440',
    ])
    expect(graph?.steps.at(-1)?.inputs.map((i) => i.name)).toEqual([
      'MAIN',
      'conv2d_last_tf',
    ])
  })

  it('skips the upscale when the output is not above the ratio', () => {
    const near = { width: 1500, height: 840 }
    expect(buildGraph(hooksOf('anime4k-upscale-s'), src, near)).toBeNull()
    expect(buildGraph(hooksOf('anime4k-restore-s'), src, near)).not.toBeNull()
  })

  it('uses the same ratio as the plan constant', () => {
    const at = (k: number) => ({
      width: Math.round(src.width * k),
      height: Math.round(src.height * k),
    })
    const hooks = hooksOf('anime4k-upscale-s')
    expect(buildGraph(hooks, src, at(UPSCALE_MIN_RATIO + 0.01))).not.toBeNull()
    expect(buildGraph(hooks, src, at(UPSCALE_MIN_RATIO - 0.01))).toBeNull()
  })
})

describe('shader translation', () => {
  it.each(ANIME4K_PASS_IDS)(
    '%s translates every pass to GLSL and WGSL',
    (id) => {
      for (const hook of hooksOf(id)) {
        const glsl = hookToGlsl(hook)
        expect(glsl).toContain('#version 300 es')
        expect(glsl).toContain('vec4 hook()')
        for (const bind of hook.binds) expect(glsl).toContain(`${bind}_raw`)
        const wgsl = hookToWgsl(hook)
        expect(wgsl).toContain('fn hook() -> vec4f')
        expect(wgsl).not.toMatch(/#define|\bvec4\s|\bmat4\(/)
        for (const bind of hook.binds) expect(wgsl).toContain(`${bind}_t:`)
      }
    }
  )

  it('reads every texel once and shares it between the ReLU halves', () => {
    const [, second] = hooksOf('anime4k-restore-s')
    const glsl = hookToGlsl(second)
    expect(glsl.match(/= conv2d_tf_texOff\(/g)).toHaveLength(9)
    expect(glsl).toContain('* relu(t0)')
    expect(glsl).toContain('* relu(-t0)')
    expect(glsl).not.toMatch(/go_[01]/)
  })

  it('keeps the CNN weights byte for byte, in order', () => {
    const weights = (text: string) => text.match(/mat4\([^)]*\)/g)
    for (const id of ANIME4K_PASS_IDS)
      for (const hook of hooksOf(id))
        expect(weights(hookToGlsl(hook))).toEqual(weights(hook.body))
  })

  it('runs the convolutions in half precision when the device can', () => {
    const hooks = hooksOf('anime4k-upscale-s')
    const conv = hookToWgsl(hooks[0], { half: true })
    expect(conv).toMatch(/^enable f16;/)
    expect(conv).toContain('mat4x4h(')
    expect(hookToWgsl(hooks[0])).not.toContain('f16')
    // Depth-to-space is position math and stays in full precision.
    const last = hooks[hooks.length - 1]
    expect(hookToWgsl(last, { half: true })).not.toContain('f16')
  })
})
