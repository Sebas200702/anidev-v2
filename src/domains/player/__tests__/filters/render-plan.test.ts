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

  it('never reads the target it writes', () => {
    const plan = planRender(cnn, source, { width: 1920, height: 1080 })
    const [restore, upscale] = plan.steps
    expect(restore.target).not.toBeNull()
    expect(upscale.target).not.toBe(restore.target)
  })

  it('drops the x2 stage when the output is not above 1.2x the source', () => {
    const plan = planRender(cnn, source, { width: 700, height: 400 })
    expect(plan.steps.map((s) => s.pass?.id)).toEqual([
      'anime4k-restore-s',
      'fit',
    ])
  })
})
