/**
 * Render plan: which pass draws where, shared by both GPU backends.
 *
 * @module domains/player/filters/pipeline/plan
 */
import { UPSCALE_MIN_RATIO } from '../anime4k/constants'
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

/** The Anime4K x2 stage only runs when the output is clearly larger. */
function upscaleApplies(source: OutputSize, out: OutputSize): boolean {
  return (
    out.width / source.width > UPSCALE_MIN_RATIO &&
    out.height / source.height > UPSCALE_MIN_RATIO
  )
}

const sizeOf = (pass: Pass, source: OutputSize, out: OutputSize) => {
  if (pass.scale === 'source') return source
  if (pass.scale === 'double') {
    return { width: source.width * 2, height: source.height * 2 }
  }
  return out
}

/**
 * Plans the draws. Intermediate targets are ping-ponged per size so no step
 * reads the texture it writes; the last step always draws to the canvas at
 * output size, whatever its nominal scale. `double` passes (the Anime4K x2
 * stage) are dropped when the output is not above `UPSCALE_MIN_RATIO` times
 * the source, as their `//!WHEN` condition says.
 */
export function planRender(
  all: readonly Pass[],
  source: OutputSize,
  out: OutputSize
): RenderPlan {
  const passes = all.filter(
    (pass) => pass.scale !== 'double' || upscaleApplies(source, out)
  )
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
    const size = sizeOf(pass, source, out)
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
