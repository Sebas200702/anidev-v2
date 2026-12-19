/**
 * Pipeline builder: resolved settings -> ordered pass list.
 *
 * @module domains/player/filters/pipeline/service
 */
import type {
  FilterSettings,
  NetSize,
  OutputSize,
  Pass,
} from '@player/filters/types'

const restoreId = (
  size: Exclude<NetSize, 'off'>,
  isSoft: boolean
): Pass['id'] =>
  `anime4k-restore-${isSoft ? 'soft-' : ''}${size === 'quality' ? 'm' : 's'}`

type AddPass = (id: Pass['id'], percent: number, scale: Pass['scale']) => void

/** Second restore after the Anime4K upscale; `sdOnly` unless HD is allowed. */
const secondRestorePass = (settings: FilterSettings): Pass | undefined => {
  if (settings.secondRestore === 'off') return undefined
  const pass: Pass = {
    id: restoreId(settings.secondRestore, settings.softLines),
    strength: 1,
    scale: 'double',
  }
  return settings.secondRestoreHd ? pass : { ...pass, sdOnly: true }
}

/** Passes of the Anime4K upscale, restores and fit. */
const addAnime4kPasses = (
  settings: FilterSettings,
  add: AddPass,
  passes: Pass[]
) => {
  const size = settings.upscaler === 'anime4k-quality' ? 'm' : 's'
  add(`anime4k-upscale-${size}`, 100, 'double')
  add('line-smooth', settings.lineSmooth, 'double')
  const second = secondRestorePass(settings)
  if (second) passes.push(second)
  if (settings.upscaleTwice) add('anime4k-upscale-s', 100, 'quad')
  add('fit', 100, 'output')
  add('rcas', settings.sharpen, 'output')
}

/** Passes of the stages that follow the line restore. */
const addUpscalePasses = (
  settings: FilterSettings,
  add: AddPass,
  passes: Pass[]
) => {
  const { upscaler, sharpen, lineSmooth } = settings
  if (upscaler === 'fsr1') {
    add('easu', 100, 'output')
    add('line-smooth', lineSmooth, 'output')
    add('rcas', sharpen, 'output')
  } else if (upscaler === 'anime4k-light' || upscaler === 'anime4k-quality') {
    addAnime4kPasses(settings, add, passes)
  } else {
    add('line-smooth', lineSmooth, 'source')
    if (upscaler === 'cas') {
      passes.push({ id: 'cas', strength: sharpen / 100, scale: 'output' })
    } else {
      add('sharpen', sharpen, 'output')
    }
  }
}

/**
 * Builds passes in the fixed order: cleanup, deband, line restore, upscale,
 * line smoothing, sharpen.
 *
 * @remarks Cleaning happens before scaling because upscalers amplify
 * artifacts. Line smoothing follows the stage that draws the lines and comes
 * before the second restore, which firms them up again. `fit` resamples the
 * Anime4K result to the output size, and RCAS sharpens it (fewer halos than
 * CAS on redrawn lines). CAS is its own sharpen and gets no extra pass.
 */
export function buildPasses(settings: FilterSettings): Pass[] {
  if (!settings.enabled) return []
  const passes: Pass[] = []
  const add = (id: Pass['id'], percent: number, scale: Pass['scale']) => {
    if (percent > 0) passes.push({ id, strength: percent / 100, scale })
  }
  add('deblock', settings.deblock, 'source')
  add('denoise', settings.denoise, 'source')
  add('deband', settings.deband, 'source')
  if (settings.lineRestore !== 'off') {
    add(restoreId(settings.lineRestore, settings.softLines), 100, 'source')
  }
  addUpscalePasses(settings, add, passes)
  return passes
}

/** Stable key of a pass list and size; also part of the still cache key. */
export function passesKey(passes: readonly Pass[], size: OutputSize): string {
  const list = passes.map((p) => `${p.id}:${p.strength}:${p.scale}`).join('>')
  return `${size.width}x${size.height}|${list}`
}
