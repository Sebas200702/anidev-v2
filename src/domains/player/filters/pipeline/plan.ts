/**
 * Render plan: which pass draws where, shared by both GPU backends.
 *
 * @module domains/player/filters/pipeline/plan
 */
import type { OutputSize, Pass } from '../types'

/** One draw: a pass (or a plain copy when `null`) into a target. */
export interface PassStep {
  pass: Pass | null
  width: number
  height: number
  /** Index into `RenderPlan.targets`, or `null` for the canvas. */
  target: number | null
}

/** Ordered draws plus the intermediate textures they need. */
export interface RenderPlan {
  steps: PassStep[]
  targets: OutputSize[]
}

/**
 * Plans the draws. Intermediate targets are ping-ponged per size so no step
 * reads the texture it writes; the last step always draws to the canvas at
 * output size, whatever its nominal scale.
 */
export function planRender(
  passes: readonly Pass[],
  source: OutputSize,
  out: OutputSize
): RenderPlan {
  if (passes.length === 0) {
    return {
      steps: [
        { pass: null, width: out.width, height: out.height, target: null },
      ],
      targets: [],
    }
  }
  const targets: OutputSize[] = []
  const steps: PassStep[] = []
  let previous: number | null = null
  passes.forEach((pass, index) => {
    if (index === passes.length - 1) {
      steps.push({ pass, width: out.width, height: out.height, target: null })
      return
    }
    const size = pass.scale === 'source' ? source : out
    let target = targets.findIndex(
      (t, i) =>
        t.width === size.width && t.height === size.height && i !== previous
    )
    if (target < 0) {
      targets.push({ width: size.width, height: size.height })
      target = targets.length - 1
    }
    steps.push({ pass, width: size.width, height: size.height, target })
    previous = target
  })
  return { steps, targets }
}
