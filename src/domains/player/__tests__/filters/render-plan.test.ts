import { describe, expect, it } from 'vitest'
import { planRender } from '@player/filters/pipeline'
import type { Pass } from '@player/filters/types'

const source = { width: 640, height: 360 }
const out = { width: 1280, height: 720 }
const pass = (id: Pass['id'], scale: Pass['scale']): Pass => ({
  id,
  strength: 0.5,
  scale,
})

describe('planRender', () => {
  it('copies straight to the canvas when there are no passes', () => {
    const plan = planRender([], source, out)
    expect(plan.steps).toEqual([
      { pass: null, width: 1280, height: 720, target: null },
    ])
    expect(plan.targets).toEqual([])
  })

  it('renders the last pass to the canvas at output size', () => {
    const plan = planRender([pass('deband', 'source')], source, out)
    expect(plan.steps).toHaveLength(1)
    expect(plan.steps[0]).toMatchObject({ target: null, width: 1280 })
  })

  it('sizes intermediate targets by pass scale', () => {
    const plan = planRender(
      [
        pass('deband', 'source'),
        pass('easu', 'output'),
        pass('rcas', 'output'),
      ],
      source,
      out
    )
    expect(plan.steps.map((s) => s.target)).toEqual([0, 1, null])
    expect(plan.targets).toEqual([
      { width: 640, height: 360 },
      { width: 1280, height: 720 },
    ])
  })

  it('shrinks first when the player box is smaller than the video', () => {
    const large = { width: 1440, height: 1080 }
    const box = { width: 902, height: 678 }
    const passes = [
      pass('denoise', 'source'),
      pass('anime4k-restore-m', 'source'),
      pass('anime4k-upscale-m', 'double'),
      pass('fit', 'output'),
    ]
    const plan = planRender(passes, large, box)
    expect(plan.steps.map((s) => s.pass?.id)).toEqual([
      undefined,
      'denoise',
      'anime4k-restore-m',
      'fit',
    ])
    expect(plan.steps.map((s) => s.target)).toEqual([0, 1, 0, null])
    expect(plan.steps.every((s) => s.width === box.width)).toBe(true)
  })

  it('keeps the full size when deblocking, which needs the block grid', () => {
    const large = { width: 1440, height: 1080 }
    const passes = [pass('deblock', 'source'), pass('rcas', 'output')]
    const plan = planRender(passes, large, { width: 902, height: 678 })
    expect(plan.steps[0]).toMatchObject({ width: 1440, height: 1080 })
  })

  it('never reads and writes the same target in one step', () => {
    const plan = planRender(
      [
        pass('deblock', 'source'),
        pass('denoise', 'source'),
        pass('deband', 'source'),
        pass('easu', 'output'),
        pass('rcas', 'output'),
      ],
      source,
      out
    )
    const targets = plan.steps.map((s) => s.target)
    for (let i = 1; i < targets.length; i++) {
      if (targets[i] !== null) expect(targets[i]).not.toBe(targets[i - 1])
    }
    expect(plan.targets.length).toBeLessThanOrEqual(3)
  })
})

describe('planRender with the Anime4K passes', () => {
  const cnn = [
    pass('anime4k-restore-s', 'source'),
    pass('anime4k-upscale-s', 'double'),
    pass('fit', 'output'),
  ]

  it('renders the x2 stage at twice the source and fits it to the canvas', () => {
    const plan = planRender(cnn, source, out)
    expect(plan.steps.map((s) => [s.pass?.id, s.width, s.height])).toEqual([
      ['anime4k-restore-s', 640, 360],
      ['anime4k-upscale-s', 1280, 720],
      ['fit', 1280, 720],
    ])
    expect(plan.steps[2].target).toBeNull()
  })

  it('resizes the x2 image with EASU when the output is another size', () => {
    const plan = planRender(cnn, source, { width: 1920, height: 1080 })
    expect(plan.steps.at(-1)?.pass?.id).toBe('easu')
  })

  it('never reads the target it writes', () => {
    const plan = planRender(cnn, source, { width: 1920, height: 1080 })
    const [restore, upscale] = plan.steps
    expect(restore.target).not.toBeNull()
    expect(upscale.target).not.toBe(restore.target)
  })

  it('restores again at twice the size only for SD sources', () => {
    const again = { ...pass('anime4k-restore-s', 'double'), sdOnly: true }
    const passes = [cnn[0], cnn[1], again, cnn[2]]
    const idsFor = (height: number) =>
      planRender(
        passes,
        { width: (height * 16) / 9, height },
        { width: 3840, height: 2160 }
      ).steps.map((s) => s.pass?.id)
    expect(idsFor(576)).toHaveLength(4)
    expect(idsFor(720)).toHaveLength(3)
  })

  it('upscales twice only when the output is far above the source', () => {
    const passes = [cnn[0], cnn[1], pass('anime4k-upscale-s', 'quad'), cnn[2]]
    const sizesFor = (out: { width: number; height: number }) =>
      planRender(passes, source, out).steps.map((s) => [s.pass?.id, s.width])
    expect(sizesFor({ width: 3840, height: 2160 })).toEqual([
      ['anime4k-restore-s', 640],
      ['anime4k-upscale-s', 1280],
      ['anime4k-upscale-s', 2560],
      ['easu', 3840],
    ])
    expect(sizesFor({ width: 1280, height: 720 })).toHaveLength(3)
  })

  it('still smooths the lines when the x2 stage is dropped', () => {
    const passes = [cnn[0], cnn[1], pass('line-smooth', 'double'), cnn[2]]
    const plan = planRender(passes, source, { width: 700, height: 400 })
    expect(plan.steps[1]).toMatchObject({
      pass: { id: 'line-smooth' },
      width: 640,
    })
  })

  it('drops the x2 stage when the output is not above 1.2x the source', () => {
    const plan = planRender(cnn, source, { width: 700, height: 400 })
    expect(plan.steps.map((s) => s.pass?.id)).toEqual([
      'anime4k-restore-s',
      'fit',
    ])
  })
})
