/**
 * Render plan: which pass draws where, shared by both GPU backends.
 *
 * @module domains/player/filters/pipeline/plan
 */
import { UPSCALE_MIN_RATIO } from '@player/filters/anime4k/constants'
import { SD_MAX_HEIGHT } from '@player/filters/constants'
import type { OutputSize, Pass } from '@player/filters/types'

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

const times = (size: OutputSize, factor: number): OutputSize => ({
  width: size.width * factor,
  height: size.height * factor,
})

/** An x2 stage only runs when the output is clearly larger than its input. */
function upscaleApplies(input: OutputSize, out: OutputSize): boolean {
  return (
    out.width / input.width > UPSCALE_MIN_RATIO &&
    out.height / input.height > UPSCALE_MIN_RATIO
  )
}

const FACTOR = { source: 1, double: 2, quad: 4 } as const

const sizeOf = (pass: Pass, source: OutputSize, out: OutputSize) =>
  pass.scale === 'output' ? out : times(source, FACTOR[pass.scale])

/**
 * Keeps the passes that make sense for these sizes.
 *
 * @remarks The x2 stages are dropped when the output is not above
 * `UPSCALE_MIN_RATIO` times their input, as their `//!WHEN` condition says;
 * line smoothing then runs at source size instead. When the enlarged image
 * still has to be resized the `fit` is EASU, which keeps the redrawn edges;
 * otherwise it is a plain copy.
 */
function passesFor(
  all: readonly Pass[],
  source: OutputSize,
  out: OutputSize
): Pass[] {
  const doubled = upscaleApplies(source, out)
  const quadrupled =
    doubled &&
    upscaleApplies(times(source, 2), out) &&
    all.some((pass) => pass.scale === 'quad')
  const drawn = times(source, quadrupled ? 4 : 2)
  const isExact = out.width === drawn.width && out.height === drawn.height
  return all.flatMap((pass): Pass[] => {
    if (pass.sdOnly && source.height > SD_MAX_HEIGHT) return []
    if (pass.scale === 'quad' && !quadrupled) return []
    if (pass.scale === 'double' && !doubled) {
      return pass.id === 'line-smooth' ? [{ ...pass, scale: 'source' }] : []
    }
    const isFit = pass.id === 'fit' && doubled && !isExact
    return [isFit ? { ...pass, id: 'easu' } : pass]
  })
}

/**
 * Whether to shrink the video before filtering it: a player box smaller than
 * the video would throw away most of the filtered pixels.
 *
 * @remarks Deblocking needs the original 8x8 block grid, so it keeps the
 * full size.
 */
const shrinksFirst = (
  all: readonly Pass[],
  source: OutputSize,
  out: OutputSize
): boolean =>
  all.length > 0 &&
  out.width < source.width &&
  out.height < source.height &&
  !all.some((pass) => pass.id === 'deblock')

/**
 * Plans the draws. Intermediate targets are ping-ponged per size so no step
 * reads the texture it writes; the last step always draws to the canvas at
 * output size, whatever its nominal scale.
 */
export function planRender(
  all: readonly Pass[],
  video: OutputSize,
  out: OutputSize
): RenderPlan {
  const isShrunk = shrinksFirst(all, video, out)
  const source = isShrunk ? out : video
  const passes = passesFor(all, source, out)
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
  if (isShrunk) {
    targets.push({ width: out.width, height: out.height })
    steps.push({ pass: null, width: out.width, height: out.height, target: 0 })
    previous = 0
  }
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
