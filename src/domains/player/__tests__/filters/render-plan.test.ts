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
